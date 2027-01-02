import { ArrowRight } from "@phosphor-icons/react/dist/ssr";
import { CDNImage as Image } from '@/components/cdn-image';
import { CopyCode } from "@/components/copy-code";
import { Link } from "@/components/site-link";
import { StructuredData } from "@/components/structured-data";
import { BrandIcon, OfferCard, PostCard } from "@/components/cards";
import { catalogAnchorTitle, getCategories, getHeroBrands, getResources, resourceHref, type CategorySlug, type ResourceSummary } from "@/lib/resources";
import { author, pageMetadata, schemaGraph, site, websiteNode } from "@/lib/site";
import { brandNames, esimGuides, esimWall, heroGroups, marquee, offers, pillarGroups, saily } from "@/lib/offers";

export const homeMetadata = pageMetadata({ title: site.title, description: site.description, path: "/" });

const REVIEW_SLUG = 'opus-5-5-vs-gpt-6-astra';
const FAN_CARDS = 5; // the fan has hand-tuned slots for five cards
const CHIP_ICONS = 6; // past this, the last slot becomes +N
// Numbers from the review article itself; the winner of each row is highlighted.
const reviewRows = [
  { label: '三轮耗时', opus: '4 小时 12 分', astra: '1 小时 9 分', winner: 'astra' },
  { label: '按 API 价折算', opus: '$59.98', astra: '$14.17', winner: 'astra' },
  { label: '5 位朋友盲评', opus: '5 票', astra: '0 票', winner: 'opus' },
];

export async function HomeView() {
  const [categories, resources, brands] = await Promise.all([getCategories(), getResources(), getHeroBrands()]);
  const fanCards = brands.filter((brand) => brand.card).slice(0, FAN_CARDS).reverse();
  const categoryTitle = new Map(categories.map((category) => [category.slug, category.title]));
  const review = resources.find((resource) => resource.slug === REVIEW_SLUG);
  const latest = resources.filter((resource) => resource.slug !== REVIEW_SLUG).slice(0, 12);
  const liveCategories = categories.filter((category) => resources.some((resource) => resource.category === category.slug));
  // The quick-reference data is hard-coded; resolve each live article's canonical URL by slug so category splits never create redirect links.
  const bySlug = new Map(resources.map((resource) => [resource.slug, resource]));
  const liveOffers = offers.flatMap((offer) => {
    const matched = bySlug.get(offer.slug);
    return matched ? [{ offer, href: resourceHref(matched), cover: matched.cover }] : [];
  });
  const hasOfferCodes = liveOffers.some(({ offer }) => Boolean(offer.code));
  const liveGuides = esimGuides.flatMap((guide) => {
    const matched = bySlug.get(guide.slug);
    return matched ? [{ guide, href: resourceHref(matched) }] : [];
  });
  const sailyArticle = bySlug.get(saily.slug);
  const sailyHref = sailyArticle ? resourceHref(sailyArticle) : undefined;
  const livePillarGroups = pillarGroups.flatMap((group) => {
    const items = group.items.flatMap((item) => {
      const matched = bySlug.get(item.slug);
      return matched ? [{ ...item, href: resourceHref(matched) }] : [];
    });
    return items.length ? [{ ...group, items }] : [];
  });
  const byCategory = new Map<CategorySlug, ResourceSummary[]>();
  for (const resource of resources) {
    const bucket = byCategory.get(resource.category);
    if (bucket) bucket.push(resource);
    else byCategory.set(resource.category, [resource]);
  }
  const archiveGroups = liveCategories.flatMap((category) => {
    const items = byCategory.get(category.slug) || [];
    return items.length ? [{ category, items }] : [];
  });

  return (
    <main id="main-content" className="homepage">
      <StructuredData value={schemaGraph(websiteNode, author)} />

      <section className="hero" aria-labelledby="hero-title">
        <div className="container hero-grid">
          <div className="hero-copy">
            <p className="hero-kicker">Mason 的实测笔记</p>
            <h1 id="hero-title">U 卡、全球账户、eSIM 的开卡实测</h1>
            <p className="hero-lede">每张卡都自己开过、付过账单。</p>
            <div className="hero-actions">
              <Link className="primary-button" href="/resources">看开卡实测<ArrowRight size={16} weight="bold" aria-hidden="true" /></Link>
              {!!liveOffers.length && <a className="secondary-button" href="#cards">核心账户速查</a>}
            </div>
          </div>
          <div className="hero-stage">
            {!!fanCards.length && <div className="hero-fan" aria-hidden="true">
              {fanCards.map(({ id, card }, index) => card && <Image key={id} src={card.src} sources={card.sources} alt="" width={card.width || 856} height={card.height || 540} preload={index === fanCards.length - 1} sizes="(max-width: 767px) 210px, 330px" />)}
            </div>}
            <div className="hero-chips">
              {heroGroups.map(({ kind, title, unit }) => {
                const group = brands.filter((brand) => brand.kind === kind);
                const shown = group.length > CHIP_ICONS ? group.slice(0, CHIP_ICONS - 1) : group;
                return !!group.length && (
                  <div className="hero-chip" key={kind}>
                    <p><strong>{title}</strong>{group.length} {unit}</p>
                    <span className="hero-chip-icons" aria-hidden="true">
                      {shown.map(({ id, icon }) => <Image className="brand-icon" key={id} src={icon.src} sources={icon.sources} alt="" width={192} height={192} sizes="28px" />)}
                      {shown.length < group.length && <span className="hero-chip-more">+{group.length - shown.length}</span>}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
        <div className="marquee" aria-label="站内教程涉及的卡和服务">
          <div className="marquee-track">
            {[0, 1].map((copy) => (
              <ul key={copy} aria-hidden={copy ? true : undefined}>
                {marquee.map(([name, kind]) => <li key={name}>{name}<span>{kind}</span></li>)}
              </ul>
            ))}
          </div>
        </div>
      </section>

      {!!liveOffers.length && <section className="container home-section" id="cards" aria-labelledby="cards-heading">
        <div className="section-head">
          <h2 id="cards-heading">核心账户与卡片速查</h2>
          <p>主力全球账户与英国银行的开户门槛与要点，点进去是完整实测教程。</p>
        </div>
        <div className="offer-grid">
          {liveOffers.map(({ offer, href, cover }) => (
            <OfferCard offer={offer} href={href} cover={cover} key={offer.slug} />
          ))}
        </div>
        <p className="disclosure" data-nosnippet>
          {hasOfferCodes ? '推广 · 通过邀请码开卡我可能获得奖励 · 门槛与规则以各机构官网为准' : '门槛与规则按 2027-01 实测核验，开户前请以各机构官网最新政策为准'}
        </p>
      </section>}

      {(sailyHref || !!liveGuides.length) && <section className="container home-section" aria-labelledby="esim-heading">
        <div className="section-head">
          <h2 id="esim-heading">eSIM 速查</h2>
          <p>海外号码的开通、写卡和保号成本实测。</p>
        </div>
        <div className="esim-grid">
          <div className="logo-wall" aria-hidden="true">
            {esimWall.map((column, index) => (
              <div key={index}>{column.map((name) => <BrandIcon name={name} size={88} key={name} />)}</div>
            ))}
          </div>
          <div className="esim-list">
            {sailyHref && <article className="esim-featured">
              <div className="esim-featured-top">
                <BrandIcon name="saily" size={28} />
                <span className="verified-tag">{saily.verifiedAt} 核验</span>
              </div>
              <div className="esim-featured-main">
                <div>
                  <h3><Link href={sailyHref}>{saily.title}</Link></h3>
                  <p>{saily.note}</p>
                  <p className="esim-keepalive">{saily.keepAlive}</p>
                </div>
                <p className="esim-price"><span>{saily.price}</span>{saily.priceNote}</p>
              </div>
              <div className="esim-code">
                <CopyCode code={saily.code} label="Saily 优惠码" className="code-button-fill" />
                <span className="disclosure" data-nosnippet>推广 · 用优惠码下单我可能获得奖励</span>
              </div>
            </article>}
            {liveGuides.map(({ guide, href }) => (
              <Link className="esim-row" href={href} key={guide.slug}>
                <span className="esim-row-copy">
                  <span className="esim-row-top">
                    <span className="esim-logos">{guide.brands.map((name) => <BrandIcon name={name} size={28} alt={brandNames[name]} key={name} />)}</span>
                    <span className="verified-tag">{guide.verifiedAt} 核验</span>
                  </span>
                  <span className="esim-row-title">{guide.title}</span>
                  <span className="esim-row-note">{guide.note}</span>
                  <span className="esim-row-meta">{guide.keepAlive}</span>
                </span>
                <ArrowRight size={20} aria-hidden="true" />
              </Link>
            ))}
          </div>
        </div>
      </section>}

      {!!livePillarGroups.length && <section className="container home-section" id="pillars" aria-labelledby="pillars-heading">
        <div className="section-head section-head-row">
          <div>
            <h2 id="pillars-heading">核心必读专题</h2>
            <p>开户顺序、港美股券商、跨境支付与税务合规的体系化实测总纲。</p>
          </div>
          <Link className="text-link" href="/resources">完整实测目录</Link>
        </div>
        <div className="pillar-groups">
          {livePillarGroups.map((group) => (
            <div className="pillar-group" key={group.id}>
              <div className="pillar-group-head">
                <h3>{group.title}</h3>
                <Link href={`/resources/${group.categorySlug}`}>专栏</Link>
              </div>
              <ul className="pillar-list">
                {group.items.map((item) => (
                  <li key={item.slug}>
                    <Link className="pillar-item" href={item.href}>
                      <span className="pillar-item-copy">
                        <span className="pillar-item-title">{item.title}</span>
                        <span className="pillar-item-note">{item.note}</span>
                      </span>
                      <ArrowRight size={16} aria-hidden="true" />
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>}

      {!!latest.length && <section className="container home-section" aria-labelledby="latest-heading">
        <div className="section-head section-head-row">
          <h2 id="latest-heading">最新文章</h2>
          <Link className="text-link" href="/resources">全部文章</Link>
        </div>
        {!!liveCategories.length && <nav className="category-nav" aria-label="按主题浏览">
          {liveCategories.map((category) => (
            <Link href={`/resources/${category.slug}`} key={category.slug}>
              {category.title}
            </Link>
          ))}
        </nav>}
        <div className="post-grid">
          {latest.map((post) => (
            <PostCard post={post} category={categoryTitle.get(post.category)} key={post.slug} />
          ))}
        </div>
      </section>}

      {review && <section className="container home-section" aria-labelledby="review-heading">
        <div className="section-head section-head-row">
          <h2 id="review-heading">AI 测评</h2>
        </div>
        <article className="review-card">
          {review.cover && <Image src={review.cover.src} sources={review.cover.sources} width={review.cover.width} height={review.cover.height} alt="" sizes="(max-width: 767px) 90vw, 580px" />}
          <div className="review-copy">
            <span className="post-meta">AI 测评{review.recordedAt && ` · ${review.recordedAt}`}</span>
            <h3><Link className="review-title-link" href={resourceHref(review)}>{review.title}</Link></h3>
            <table className="review-table">
              <thead><tr><th scope="col">对比项</th><th scope="col">Opus 5.5</th><th scope="col">GPT-6 Astra</th></tr></thead>
              <tbody>
                {reviewRows.map((row) => (
                  <tr key={row.label}>
                    <th scope="row">{row.label}</th>
                    <td className={row.winner === 'opus' ? 'is-winner' : undefined}>{row.opus}</td>
                    <td className={row.winner === 'astra' ? 'is-winner' : undefined}>{row.astra}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <Link className="text-link" href={resourceHref(review)}>读完整测评和两份订阅的付款方式</Link>
          </div>
        </article>
      </section>}

      {!!archiveGroups.length && <section className="container home-section home-archive" id="archive" aria-labelledby="archive-heading">
        <div className="section-head">
          <h2 id="archive-heading">全部实测归档</h2>
          <p>按专栏收录全部 {resources.length} 篇开户、出入金与保号实测记录。</p>
        </div>
        <div className="archive-groups">
          {archiveGroups.map(({ category, items }) => (
            <section className="archive-group" key={category.slug} aria-labelledby={`archive-${category.slug}`}>
              <div className="archive-group-head">
                <h3 id={`archive-${category.slug}`}>
                  <Link href={`/resources/${category.slug}`}>{category.title}</Link>
                </h3>
                <span>{items.length} 篇</span>
              </div>
              <ul className="archive-list">
                {items.map((article) => (
                  <li key={article.slug}>
                    <Link className="archive-link" href={resourceHref(article)}>
                      {catalogAnchorTitle(article)}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      </section>}
    </main>
  );
}
