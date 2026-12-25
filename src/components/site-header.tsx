import { ArrowUpRight, XLogo } from "@phosphor-icons/react/dist/ssr";
import { headerCategories, site } from "@/lib/site";
import { Link } from "./site-link";
import { ThemeToggle } from "./theme-toggle";

export function SiteHeader() {
  return (
    <header className="site-header">
      <div className="container site-header-inner">
        <Link href="/" className="wordmark" aria-label="Mason 首页">
          Mason<span className="brand-dot">.</span>
        </Link>
        <nav aria-label="主导航" className="main-nav">
          <div className="nav-categories">
            {headerCategories.map((category) => (
              <Link className="nav-pill" href={`/resources/${category.slug}`} key={category.slug}>{category.title}</Link>
            ))}
          </div>
          <Link className="nav-pill" href="/resources">精选资源</Link>
          <a
            href={site.social}
            target="_blank"
            rel="noopener noreferrer"
            className="nav-pill social-link"
            aria-label="在 X 上查看 Mason（新标签页）"
          >
            <XLogo size={18} aria-hidden="true" />
            <ArrowUpRight size={16} aria-hidden="true" />
          </a>
          <ThemeToggle />
        </nav>
      </div>
    </header>
  );
}
