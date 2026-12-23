// The site's shared chrome: the skip link, the header row and the footer.
// Every page renders <SiteHeader /> then its own content, then <SiteFooter />.
// Words the chrome writes come from lib/ui-strings; the links, groups, brand
// and note come from lib/site-config (the one config the whole site reads).
import { Brand, Footer, Header } from "@/components/Layout";
import { siteConfig } from "@/lib/site-config";
import { uiStringsFor } from "@/lib/ui-strings";

/**
 * The header band: the skip link first, then the brand, the nav links with
 * aria-current on the page's own link, and the kit's drawer for a narrow
 * screen. `active` is the route path the page was rendered for ("/pricing/").
 */
export function SiteHeader({ active = "" }: { active?: string }) {
  const t = uiStringsFor(siteConfig.language);
  const nav = siteConfig.nav ?? [];
  return (
    <>
      <a className="ss-skip" href="#main">{t.skipToContent}</a>
      <Header
        brand={<Brand name={siteConfig.brandName} logo={siteConfig.brandLogo ?? undefined} />}
        links={nav.map((item) => (
          <a key={item.href} href={item.href} aria-current={item.href === active ? "page" : undefined}>
            {item.label}
          </a>
        ))}
        menuLabel={t.menuLabel}
      />
    </>
  );
}

/** The footer band: one column per group from the config, then the small print. */
export function SiteFooter() {
  const groups = siteConfig.footerGroups ?? [];
  return (
    <Footer smallprint={siteConfig.footerNote ?? undefined}>
      {groups.map((group) => (
        <nav key={group.title} className="ss-footer-group" aria-label={group.title}>
          <h2>{group.title}</h2>
          <ul>
            {group.links.map((link) => (
              <li key={link.href}>
                <a href={link.href}>{link.label}</a>
              </li>
            ))}
          </ul>
        </nav>
      ))}
    </Footer>
  );
}
