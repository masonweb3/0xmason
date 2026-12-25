import { ArrowRight, Warning } from "@phosphor-icons/react/dist/ssr";
import { CDNImage as Image } from './cdn-image';
import { CopyCode } from "./copy-code";
import { Link } from "./site-link";
import { resourceHref, type ArticleImage, type ResourceSummary } from "@/lib/resources";
import { brandIcon, cardImage, type Offer } from "@/lib/offers";

export function BrandIcon({ name, size, alt = '' }: { name: string; size: number; alt?: string }) {
  return <Image className="brand-icon" src={brandIcon(name)} alt={alt} width={size} height={size} sizes={`${size}px`} />;
}

export function OfferCard({ offer, href, cover }: { offer: Offer; href?: string; cover?: ArticleImage }) {
  const targetHref = href || resourceHref({ category: 'global-accounts', slug: offer.slug });
  const hasCardRender = Boolean(offer.card);
  const monogram = offer.monogram || offer.name.slice(0, 1);

  return (
    <article className={hasCardRender ? "offer-card offer-card-render" : "offer-card"}>
      {offer.card ? (
        <div className="offer-render">
          <Image src={cardImage(offer.card)} alt={offer.cardAlt || offer.name} width={856} height={540} sizes="(max-width: 1099px) 96px, 200px" />
        </div>
      ) : cover ? (
        <Link className="offer-cover" href={targetHref} tabIndex={-1}>
          <Image src={cover.src} sources={cover.sources} alt={offer.cardAlt || `${offer.name} 开户实测教程`} width={cover.width} height={cover.height} sizes="(max-width: 767px) 90vw, (max-width: 1099px) 44vw, 260px" />
        </Link>
      ) : null}
      <div className="offer-meta">
        <span className="verified-tag">{offer.verifiedAt} 核验</span>
        {offer.statusBadge && (
          <span className={offer.statusTone === 'warn' ? 'status-badge status-badge-warn' : 'status-badge'}>
            {offer.statusBadge}
          </span>
        )}
      </div>
      <div className="offer-name">
        {offer.brand ? <BrandIcon name={offer.brand} size={32} /> : <span className="brand-monogram" aria-hidden="true">{monogram}</span>}
        <div>
          <h3><Link className="offer-title-link" href={targetHref}>{offer.name}</Link></h3>
          <span className="offer-requirement">{offer.warn && <Warning size={14} aria-hidden="true" />}{offer.requirement}</span>
        </div>
      </div>
      <p className="offer-figure"><span>{offer.figure}</span>{offer.figureNote}</p>
      {offer.promo && <p className="offer-promo">{offer.promo}</p>}
      <p className="offer-perk">{offer.perk}</p>
      {offer.statusNote && (
        <p className="offer-status-note">
          <Warning size={14} aria-hidden="true" />
          <span>{offer.statusNote}</span>
        </p>
      )}
      <div className="offer-actions">
        {offer.code ? (
          <>
            <CopyCode code={offer.code} label={`${offer.name} 邀请码`} />
            <Link className="round-button" href={targetHref} aria-label={`看 ${offer.name} 教程`}>
              <ArrowRight size={16} weight="bold" aria-hidden="true" />
            </Link>
          </>
        ) : (
          <Link className="offer-cta" href={targetHref}>
            <span>看实测教程</span>
            <ArrowRight size={15} weight="bold" aria-hidden="true" />
          </Link>
        )}
      </div>
    </article>
  );
}

export function PostCard({ post, category }: { post: ResourceSummary; category?: string }) {
  return (
    <Link className="post-card" href={resourceHref(post)}>
      {post.cover && <Image src={post.cover.src} sources={post.cover.sources} width={post.cover.width} height={post.cover.height} alt="" sizes="(max-width: 767px) 112px, 384px" />}
      <span className="post-meta">{category}{post.recordedAt && ` · ${post.recordedAt}`}</span>
      <span className="post-title">{post.title}</span>
    </Link>
  );
}
