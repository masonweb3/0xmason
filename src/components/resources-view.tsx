import type { Metadata } from "next";
import { ArrowRight } from "@phosphor-icons/react/dist/ssr";
import { getCategories, getResources, categoryCount, resourceHref, type CategorySlug, type ResourceSummary } from "@/lib/resources";
import { CategoryArtwork } from "@/components/category-artwork";
import { Link } from "@/components/site-link";
import { author, breadcrumbs, collectionPageSchema, pageMetadata, schemaGraph, websiteNode } from "@/lib/site";
import { StructuredData } from "@/components/structured-data";

const RESOURCES_TITLE = "海外银行、U 卡、港美股与 eSIM 实测目录";
const RESOURCES_DESCRIPTION = "Mason 的海外银行开户、U 卡支付、港美股券商、全球账户出入金、CRS 税务、海外 eSIM 保号与网络工具实测全目录，收录全部实操教程。";

function catalogAnchorTitle(article: ResourceSummary) {
  const concise = (article.seoTitle || "").replace(/\s*·\s*Mason\s*$/u, "").trim();
  return concise || article.title;
}

export const resourcesMetadata: Metadata = pageMetadata({
  title: RESOURCES_TITLE,
  description: RESOURCES_DESCRIPTION,
  path: "/resources",
});

export async function ResourcesCatalogView() {
  const [categories, articles] = await Promise.all([getCategories(), getResources()]);
  const byCategory = new Map<CategorySlug, ResourceSummary[]>();
  for (const article of articles) {
    const bucket = byCategory.get(article.category);
    if (bucket) bucket.push(article);
    else byCategory.set(article.category, [article]);
  }
  const groupedCategories = categories.flatMap((category) => {
    const items = byCategory.get(category.slug) || [];
    return items.length ? [{ category, items }] : [];
  });
  const schemaItems = articles.length
    ? articles.map((article) => ({ name: catalogAnchorTitle(article), path: resourceHref(article) }))
    : categories.map((category) => ({ name: category.title, path: `/resources/${category.slug}` }));

  return (
    <main id="main-content" className="container library-page">
      <StructuredData value={schemaGraph(
        websiteNode,
        author,
        breadcrumbs([{ name: "首页", path: "/" }, { name: "精选资源", path: "/resources" }]),
        collectionPageSchema({
          name: RESOURCES_TITLE,
          description: RESOURCES_DESCRIPTION,
          path: "/resources",
          items: schemaItems,
        }),
      )} />
      <nav className="breadcrumb" aria-label="面包屑"><Link href="/">首页</Link><span aria-hidden="true">/</span><span>精选资源</span></nav>
      <div className="page-intro">
        <h1>{RESOURCES_TITLE}</h1>
        <p>按主题浏览分类专栏，或在下方索引中直达全部实测教程。</p>
      </div>
      <div className="category-index">
        {categories.map((category) => (
          <Link href={`/resources/${category.slug}`} className="category-index-item" key={category.slug}>
            <CategoryArtwork category={category.slug} />
            <div className="category-index-copy">
              <h2 id={`category-${category.slug}`}>{category.title}</h2>
              <p>{category.description}</p>
              <span className="directory-count">{categoryCount(articles, category.slug)}</span>
            </div>
            <ArrowRight size={24} aria-hidden="true" className="resource-arrow" />
          </Link>
        ))}
      </div>

      {!!groupedCategories.length && (
        <section className="catalog-all" aria-labelledby="catalog-all-heading">
          <div className="directory-heading">
            <h2 id="catalog-all-heading">全部实测文章索引</h2>
            <span>共 {articles.length} 篇文章</span>
          </div>
          <div className="catalog-groups">
            {groupedCategories.map(({ category, items }) => (
              <section className="catalog-group" key={category.slug} aria-labelledby={`catalog-${category.slug}`}>
                <div className="catalog-group-head">
                  <h3 id={`catalog-${category.slug}`}>
                    <Link href={`/resources/${category.slug}`}>{category.title}</Link>
                  </h3>
                  <Link className="catalog-group-more" href={`/resources/${category.slug}`}>
                    <span>进入专栏（{items.length}）</span>
                    <ArrowRight size={14} aria-hidden="true" />
                  </Link>
                </div>
                <ul className="catalog-grid">
                  {items.map((article) => (
                    <li key={article.slug}>
                      <a className="catalog-item" href={resourceHref(article)}>
                        <span className="catalog-item-title">{catalogAnchorTitle(article)}</span>
                        {article.recordedAt && (
                          <time className="catalog-item-date" dateTime={article.recordedAt}>
                            {article.recordedAt}
                          </time>
                        )}
                      </a>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
