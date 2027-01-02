#!/usr/bin/env python3
"""Crawl rendered HTML and the live sitemap using only Python's standard library."""

import argparse
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone
from html.parser import HTMLParser
import json
from pathlib import Path
import ssl
import sys
import time
from urllib.error import HTTPError, URLError
from urllib.parse import unquote, urljoin, urlsplit, urlunsplit
from urllib.request import Request, build_opener, HTTPRedirectHandler
import xml.etree.ElementTree as ET


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None


def read(url, method="GET", extra_headers=None):
    hdrs = {"User-Agent": "Googlebot/2.1 (+http://www.google.com/bot.html)"}
    if extra_headers:
        hdrs.update(extra_headers)
    last_err = None
    for attempt in range(3):
        request = Request(url, method=method, headers=hdrs)
        try:
            response = build_opener(NoRedirect).open(request, timeout=45)
            with response:
                return response.status, {key.lower(): value for key, value in response.headers.items()}, response.read().decode("utf-8", errors="replace")
        except HTTPError as error:
            with error:
                return error.status, {key.lower(): value for key, value in error.headers.items()}, error.read().decode("utf-8", errors="replace")
        except (URLError, ssl.SSLError, TimeoutError, ConnectionError) as error:
            last_err = error
            if attempt == 2:
                raise
            time.sleep(0.6 * (attempt + 1))
    raise last_err


class Page(HTMLParser):
    def __init__(self, html):
        super().__init__(convert_charrefs=True)
        self.meta, self.links, self.images, self.videos, self.nav_labels, self.schemas, self.times = {}, [], [], [], [], [], []
        self.canonicals, self.titles, self.headings, self.ids, self.icons, self.font_preloads = [], [], [], [], [], []
        self.nosnippets = 0
        self.language, self.capture, self.text = "", "", ""
        self.feed(html)

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if "data-nosnippet" in attrs:
            self.nosnippets += 1
        if "id" in attrs:
            self.ids.append(attrs["id"])
        if tag == "nav" and attrs.get("aria-label"):
            self.nav_labels.append(attrs["aria-label"])
        if tag == "video":
            self.videos.append(attrs)
        if tag == "html":
            self.language = attrs.get("lang", "")
        if tag == "meta":
            key = attrs.get("name", attrs.get("property", "")).lower()
            self.meta.setdefault(key, []).append(attrs.get("content", ""))
        if tag == "link":
            if attrs.get("rel") == "canonical":
                self.canonicals.append(attrs.get("href", ""))
            if attrs.get("rel") in ("icon", "apple-touch-icon"):
                self.icons.append(attrs.get("href", ""))
            if attrs.get("rel") == "preload" and attrs.get("as") == "font":
                self.font_preloads.append(attrs.get("href", ""))
        if tag == "a" and attrs.get("href"):
            self.links.append(attrs)
        if tag == "img":
            self.images.append(attrs)
        if tag == "time":
            self.times.append(attrs.get("datetime"))
        if tag in ("title", "h1") or (tag == "script" and attrs.get("type") == "application/ld+json"):
            self.capture, self.text = tag, ""

    def handle_data(self, data):
        if self.capture:
            self.text += data

    def handle_endtag(self, tag):
        if tag != self.capture:
            return
        if tag == "title":
            self.titles.append(self.text.strip())
        elif tag == "h1":
            self.headings.append(self.text.strip())
        elif tag == "script":
            value = json.loads(self.text)
            self.schemas.extend(value.get("@graph", [value]) if isinstance(value, dict) else value)
        self.capture, self.text = "", ""

    def one(self, key):
        values = self.meta.get(key, [])
        assert len(values) == 1 and values[0].strip(), f"Missing or duplicate {key}"
        return values[0]


def clean(url):
    parts = urlsplit(url)
    return urlunsplit((parts.scheme, parts.netloc, parts.path or "/", "", ""))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("origin", nargs="?", default="https://0xmason.com")
    parser.add_argument("--noindex", action="store_true", help="Verify an isolated local or preview build")
    parser.add_argument("--report", type=Path)
    args = parser.parse_args()
    base = args.origin.rstrip("/")
    assert urlsplit(base).scheme in ("http", "https") and not urlsplit(base).username, "Use an HTTP(S) origin"
    canonical_base = "https://0xmason.com"
    failures, warnings, checked, pages, assets = [], [], [], {}, set()
    inbound_links = {}

    def require(condition, label):
        if not condition:
            failures.append(label)

    def warn(condition, label):
        if not condition:
            warnings.append(label)

    def robots_noindex(headers):
        return "noindex" in headers.get("x-robots-tag", "").lower()

    status, _, robots = read(base + "/robots.txt")
    require(status == 200, "robots.txt must return 200")
    if args.noindex:
        require("Disallow: /\n" in robots, "Non-production robots must disallow crawling")
    else:
        require(f"Sitemap: {canonical_base}/sitemap.xml" in robots, "robots sitemap reference")
        require("Disallow: /\n" not in robots, "Production robots blocks the whole site")
        for path in ("/admin", "/api", "/preview"):
            require(f"Disallow: {path}" in robots, f"robots boundary {path}")

    status, headers, xml = read(base + "/sitemap.xml")
    require(status == 200 and "xml" in headers.get("content-type", ""), "Sitemap status and XML content type")
    ns = {
        "s": "http://www.sitemaps.org/schemas/sitemap/0.9",
        "image": "http://www.google.com/schemas/sitemap-image/1.1",
        "video": "http://www.google.com/schemas/sitemap-video/1.1",
    }
    root = ET.fromstring(xml)
    require(root.tag == f"{{{ns['s']}}}urlset", "Sitemap namespace")
    entries = root.findall("s:url", ns)
    sitemap = {entry.findtext("s:loc", namespaces=ns): entry for entry in entries}
    require(len(sitemap) == len(entries), "Duplicate sitemap URLs")
    require(len(entries) <= 100, "Audit crawl limit is 100 pages; raise it explicitly when the site grows")
    require(not sitemap if args.noindex else bool(sitemap), "Sitemap indexing mode")
    for url, entry in sitemap.items():
        require(url is not None and clean(url) == url and url.startswith(canonical_base + "/"), f"Invalid sitemap URL: {url}")
        path = urlsplit(url).path
        require(not path.startswith(("/admin", "/api", "/preview")), f"Private sitemap URL: {path}")
        lastmod = entry.findtext("s:lastmod", namespaces=ns)
        if lastmod:
            require(datetime.fromisoformat(lastmod.replace("Z", "+00:00")) <= datetime.now(timezone.utc), f"Future lastmod: {path}")
        for image in entry.findall("image:image/image:loc", ns):
            assets.add(image.text)
        for thumb in entry.findall("video:video/video:thumbnail_loc", ns):
            assets.add(thumb.text)

    status, feed_headers, feed_xml = read(base + "/feed.xml")
    require(status == 200 and "xml" in feed_headers.get("content-type", ""), "RSS feed status and XML content type")
    feed_ns = {"atom": "http://www.w3.org/2005/Atom", "media": "http://search.yahoo.com/mrss/"}
    feed_root = ET.fromstring(feed_xml)
    require(feed_root.tag == "rss", "RSS feed root element")
    hub_links = [
        el.attrib.get("href")
        for el in feed_root.findall("channel/atom:link", feed_ns)
        if el.attrib.get("rel") == "hub"
    ]
    require("https://pubsubhubbub.appspot.com/" in hub_links, "RSS feed declares Google WebSub hub")

    queue = ["/", "/resources"] + [urlsplit(url).path for url in sitemap]
    indexable = set()
    while queue:
        path = queue.pop(0)
        if path in pages:
            continue
        if len(pages) >= 100:
            failures.append("Internal crawl exceeded 100 pages")
            break
        status, headers, html = read(base + path)
        require(status == 200, f"{path}: linked page returns {status}")
        page = Page(html)
        pages[path] = page
        require(page.language == "zh-CN", f"{path}: document language")
        require(len(page.titles) == 1 and bool(page.titles[0]), f"{path}: unique, nonempty title")
        require(len(page.headings) == 1 and bool(page.headings[0]), f"{path}: one rendered H1")
        require(len(page.ids) == len(set(page.ids)), f"{path}: duplicate anchor IDs")
        require(len(page.nav_labels) == len(set(page.nav_labels)), f"{path}: duplicate <nav aria-label> landmarks ({page.nav_labels})")
        require(len(page.canonicals) == 1 and clean(page.canonicals[0]) == clean(canonical_base + path), f"{path}: canonical target")
        try:
            page.one("description")
            require("width=device-width" in page.one("viewport"), f"{path}: mobile viewport")
            noindex = "noindex" in page.one("robots")
            if args.noindex:
                require(noindex and robots_noindex(headers), f"{path}: non-production noindex metadata and header")
            elif not noindex:
                indexable.add(canonical_base + path)
                require(not robots_noindex(headers) and "noindex" not in page.one("googlebot"), f"{path}: conflicting index directives")
                cache_control = headers.get("cache-control", "").lower()
                cdn_cache = (headers.get("cdn-cache-control", "") + " " + headers.get("vercel-cdn-cache-control", "")).lower()
                warn("no-store" not in cache_control or "s-maxage" in cdn_cache, f"{path}: public page disables edge caching ({cache_control})")
            if page.titles:
                warn(len(page.titles[0]) <= 36, f"{path}: long SEO title ({len(page.titles[0])} chars)")
                require("—" not in page.titles[0] and "–" not in page.titles[0], f"{path}: dash in SEO title ({page.titles[0]})")
            if page.meta.get("description"):
                warn(len(page.meta["description"][0]) <= 120, f"{path}: long meta description ({len(page.meta['description'][0])} chars)")
                require("—" not in page.meta["description"][0] and "–" not in page.meta["description"][0], f"{path}: dash in meta description")
            for key in ("og:title", "og:description", "og:image", "twitter:title", "twitter:description", "twitter:image"):
                page.one(key)
            require(page.one("twitter:card") == "summary_large_image", f"{path}: social card")
            require(clean(page.one("og:url")) == clean(canonical_base + path), f"{path}: OG canonical alignment")
            assets.update(page.meta["og:image"] + page.meta["twitter:image"])
        except AssertionError as error:
            failures.append(f"{path}: {error}")
        for image in page.images:
            require("alt" in image, f"{path}: image missing alt attribute")
            require(not image.get("sizes") or bool(image.get("srcset")), f"{path}: img has sizes without srcset")
            assets.add(image.get("src", ""))
        for video in page.videos:
            require(bool(video.get("poster")), f"{path}: video missing poster thumbnail")
            assets.add(video.get("poster", ""))
        assets.update(page.icons)
        require(all("geistmono" not in href.lower() for href in page.font_preloads), f"{path}: GeistMono must not block <head> font preloads")

        def collect_jsonld_ids(obj, defined, referenced):
            if isinstance(obj, dict):
                node_id = obj.get("@id")
                if node_id:
                    if len(obj.keys()) > 2 or ("@type" in obj and set(obj.keys()) > {"@id", "@type"}):
                        defined.add(node_id)
                    else:
                        referenced.add(node_id)
                for val in obj.values():
                    collect_jsonld_ids(val, defined, referenced)
            elif isinstance(obj, list):
                for item in obj:
                    collect_jsonld_ids(item, defined, referenced)

        defined_ids, referenced_ids = set(), set()
        collect_jsonld_ids(page.schemas, defined_ids, referenced_ids)
        dangling = sorted(referenced_ids - defined_ids)
        require(not dangling, f"{path}: dangling JSON-LD @id references: {dangling}")
        for link in page.links:
            destination = urlsplit(urljoin(base + path, link["href"]))
            if destination.scheme not in ("http", "https") or destination.netloc != urlsplit(base).netloc:
                continue
            target = destination.path or "/"
            if target.startswith(("/admin", "/api", "/preview", "/_next")) or "." in target.rsplit("/", 1)[-1]:
                continue
            require("nofollow" not in link.get("rel", "").split(), f"{path}: public internal link marked nofollow: {target}")
            if target != path:
                inbound_links.setdefault(target, set()).add(path)
            queue.append(target)
        schemas = {schema.get("@type"): schema for schema in page.schemas}
        if path == "/":
            require({"WebSite", "Person"}.issubset(schemas), "Homepage site and author structured data")
        else:
            crumbs = schemas.get("BreadcrumbList", {}).get("itemListElement", [])
            require(bool(crumbs), f"{path}: breadcrumb structured data")
            for position, item in enumerate(crumbs, 1):
                require(item.get("position") == position and bool(item.get("name")) and item.get("item", "").startswith(canonical_base), f"{path}: breadcrumb item {position}")
        if path.count("/") == 3 and path.startswith("/resources/"):
            article = schemas.get("BlogPosting", {})
            require(bool(article) and article.get("headline") == page.headings[0], f"{path}: article headline matches visible content")
            require(article.get("author", {}).get("name") == "Mason" and bool(article.get("author", {}).get("url")), f"{path}: article author")
            published = article.get("datePublished")
            require(bool(published) and published in page.times, f"{path}: visible article publish date")
            require(page.meta.get("article:published_time") == [published], f"{path}: article publish date agrees with OG")
            modified = article.get("dateModified")
            require(bool(modified) and modified in page.times, f"{path}: visible article update date")
            require(page.meta.get("article:modified_time") == [modified], f"{path}: article date agrees with OG")
            images = article.get("image")
            require(isinstance(images, list) and bool(images) and all(isinstance(img, dict) and img.get("@type") == "ImageObject" and bool(img.get("url")) and bool(img.get("license")) and bool(img.get("acquireLicensePage")) for img in images), f"{path}: article ImageObject structured data")
            if page.videos:
                vobjs = article.get("video", [])
                require(isinstance(vobjs, list) and len(vobjs) == len(page.videos) and all(v.get("@type") == "VideoObject" and bool(v.get("thumbnailUrl")) and bool(v.get("duration")) for v in vobjs), f"{path}: VideoObject structured data matches embedded videos")
            if not args.noindex and canonical_base + path in sitemap:
                entry = sitemap[canonical_base + path]
                require(entry.findtext("s:lastmod", namespaces=ns) == modified, f"{path}: lastmod agrees with article")
                require(bool(entry.findall("image:image", ns)), f"{path}: sitemap article images")
                require(not entry.findall("video:video", ns), f"{path}: supplementary article videos must not declare watch-page video:video in sitemap.xml")
        checked.append({"path": path, "status": status, "title": page.titles[0] if page.titles else ""})

    titles = [page.titles[0] for page in pages.values() if page.titles]
    descriptions = [page.meta["description"][0] for page in pages.values() if page.meta.get("description")]
    require(len(titles) == len(set(titles)), "Duplicate titles across pages")
    require(len(descriptions) == len(set(descriptions)), "Duplicate descriptions across pages")
    if not args.noindex:
        require(indexable == set(sitemap), f"Sitemap and crawlable indexable pages differ: {indexable.symmetric_difference(sitemap)}")
    for path, page in pages.items():
        for link in page.links:
            destination = urlsplit(urljoin(base + path, link["href"]))
            if destination.netloc == urlsplit(base).netloc and destination.fragment and destination.path in pages:
                require(unquote(destination.fragment) in pages[destination.path].ids, f"{path}: missing anchor {destination.fragment}")
    for path in ("/admin", "/api/articles", "/preview/0"):
        _, headers, _ = read(base + path)
        require(robots_noindex(headers), f"{path}: missing noindex response header")
    for path in ("/seo-missing-page", "/resources/seo-missing-category", "/resources/global-accounts/seo-missing-article"):
        status, _, html = read(base + path)
        require(status == 404 and "noindex" in html, f"{path}: real 404 with noindex, received {status}")
    for url in assets:
        require(urlsplit(url).netloc == "cdn.0xmason.com" and urlsplit(url).scheme == "https", "Image outside HTTPS CDN")
        require(urlsplit(url).path.endswith((".webp", ".ico", ".png")), "Unexpected image format")
    for path in pages:
        if path.count("/") == 3 and path.startswith("/resources/"):
            in_deg = len(inbound_links.get(path, set()))
            warn(in_deg >= 2, f"{path}: low internal in-degree ({in_deg})")
            if not args.noindex:
                require("/" in inbound_links.get(path, set()), f"{path}: missing Click-Depth-1 link from homepage (/)")
    if not args.noindex:
        def asset_status(url):
            status, headers, _ = read(url, "HEAD")
            return url, status, headers
        with ThreadPoolExecutor(max_workers=4) as pool:
            for url, status, headers in pool.map(asset_status, sorted(assets)):
                require(status == 200 and headers.get("content-type", "").startswith("image/"), f"Unavailable image: {url}")
                require(not robots_noindex(headers), f"Image blocks indexing: {url}")
                if "/media/" in urlsplit(url).path:
                    warn("max-age=" in headers.get("cache-control", "").lower(), f"Media image missing Cache-Control: {url}")
        sample_cat = next((p for p in sorted(pages) if p.count("/") == 2 and p.startswith("/resources/")), None)
        sample_art = next((p for p in sorted(pages) if p.count("/") == 3 and p.startswith("/resources/")), None)
        etag_targets = ["/", "/resources", "/about", "/sitemap.xml", "/feed.xml"] + ([sample_cat] if sample_cat else []) + ([sample_art] if sample_art else [])
        for target in etag_targets:
            st1, h1, body1 = read(base + target)
            etag = h1.get("etag")
            require(st1 == 200 and bool(etag), f"{target}: emits ETag header")
            if target == sample_art and pages.get(target) and any("article-cover" in img.get("class", "") for img in pages[target].images):
                head_html = body1.split("</head>", 1)[0]
                require('as="image"' in head_html and 'rel="preload"' in head_html, f"{target}: hoists LCP cover image preload into <head>")
            if etag:
                st2, _, _ = read(base + target, extra_headers={"If-None-Match": etag})
                require(st2 in (200, 304) and (st2 == 304 or target not in ("/about", "/sitemap.xml", "/feed.xml")), f"{target}: conditional ETag validation ({st2})")
                warn(st2 == 304, f"{target}: conditional request returned {st2} instead of 304")
        for source, target in (
            ("/resources/ai-subscriptions", "/resources/u-cards"),
            ("/resources/ai-subscriptions/bybit-eu", "/resources/u-cards/bybit-eu"),
            ("/resources/ai-subscriptions/schwab-open", "/resources/brokers/schwab-open"),
        ):
            status, headers, _ = read(base + source)
            require(status in (301, 308) and urljoin(base, headers.get("location", "")) == base + target, f"Single-hop permanent legacy redirect: {source} -> {headers.get('location')}")
        miss_status, _, miss_html = read(base + "/resources/ai-subscriptions/seo-missing-article")
        require(miss_status == 404 and "noindex" in miss_html, f"/resources/ai-subscriptions/seo-missing-article: direct 404 without redirect-to-404, received {miss_status}")
        for origin in ("http://0xmason.com", "http://www.0xmason.com", "https://www.0xmason.com"):
            suffix = "/resources?seo-check=1"
            # Vercel upgrades HTTP on the same host before applying its www redirect.
            target = "https://www.0xmason.com" if origin == "http://www.0xmason.com" else canonical_base
            status, headers, _ = read(origin + suffix)
            require(status in (301, 308) and headers.get("location") == target + suffix, f"HTTPS/domain redirect preserves path and query: {origin}")
            if target != canonical_base:
                status, headers, _ = read(target + suffix)
                require(status in (301, 308) and headers.get("location") == canonical_base + suffix, f"HTTPS www redirect reaches canonical host: {origin}")

    report = {"checkedAt": datetime.now(timezone.utc).isoformat(), "origin": base, "mode": "noindex" if args.noindex else "production", "pages": checked, "sitemapURLs": len(sitemap), "images": len(assets), "warnings": warnings, "failures": failures}
    if args.report:
        args.report.parent.mkdir(parents=True, exist_ok=True)
        args.report.write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n")
    for item in checked:
        print(f"CHECK {item['path']}")
    for warning in warnings:
        print(f"WARN {warning}", file=sys.stderr)
    for failure in failures:
        print(f"FAIL {failure}", file=sys.stderr)
    print(f"SEO: {len(pages)} pages, {len(sitemap)} sitemap URLs, {len(assets)} images, {len(warnings)} warnings, {len(failures)} failures")
    return bool(failures)


if __name__ == "__main__":
    sys.exit(main())
