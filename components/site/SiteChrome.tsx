// The site's shared chrome: the skip link, the header row and the footer.
// Every page renders <SiteHeader /> then its own content, then <SiteFooter />.
// Words the chrome writes come from lib/ui-strings; the links, groups, brand
// and note come from lib/site-config (the one config the whole site reads).
"use client";

import { usePathname } from "next/navigation";
import { Brand, Footer, Header } from "@/components/Layout";
import { normalizeRoutePath, siteConfig } from "@/lib/site-config";
import type { SiteConfig } from "@/lib/site-config";
import { uiStringsFor } from "@/lib/ui-strings";

/**
 * The header band: the skip link first, then the brand, the nav links with
 * aria-current on the page's own link, and the kit's drawer for a narrow
 * screen. The page's own route comes from usePathname; a page that renders
 * ahead of the router may pass `currentPath` to override it.
 */
export function SiteHeader({
  config = siteConfig,
  currentPath,
}: {
  config: SiteConfig;
  currentPath?: string;
}) {
  const t = uiStringsFor(config.language);
  const nav = config.nav ?? [];
  const pathname = usePathname();
  const active = normalizeRoutePath(currentPath ?? pathname ?? "");
  const logo = config.brandLogo
    ? <img src={config.brandLogo} alt="" className="brand-logo" width={32} height={32} />
    : undefined;
  return (
    <>
      <a className="ss-skip" href="#main">{t.skipToContent}</a>
      <Header
        brand={<Brand name={config.brandName} logo={logo} />}
        links={nav.map((item) => (
          <a
            key={item.href}
            href={item.href}
            aria-current={normalizeRoutePath(item.href) === active ? "page" : undefined}
          >
            {item.label}
          </a>
        ))}
        menuLabel={t.menuLabel}
      />
    </>
  );
}

/** The footer band: one column per group from the config, then the small print. */
export function SiteFooter({ config }: { config: SiteConfig }) {
  const groups = config.footerGroups ?? [];
  return (
    <Footer smallprint={config.footerNote ?? undefined}>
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
