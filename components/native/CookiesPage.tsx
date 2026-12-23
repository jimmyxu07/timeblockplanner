// /cookies/ — the cookie policy: the storage this site uses (it uses no
// non-essential cookies), its non-affiliation note, and the operator contact.
import { SiteFooter, SiteHeader } from "@/components/site/SiteChrome";
import { siteConfig } from "@/lib/site-config";
import type { Route, SiteConfig } from "@/lib/site-config";
import type { PageContent } from "@/lib/content";
import { Doc } from "./Doc";

export default function CookiesPage({ route, content, config }: { route: Route; content: PageContent; config: SiteConfig }) {
  void config;
  const page = content as PageContent & { schema?: { dateModified?: string } };
  return (
    <>
      <SiteHeader config={siteConfig} />
      <main id="main">
        <Doc
          content={content}
          meta={
            page.schema?.dateModified ? (
              <>
                Last updated <time dateTime={page.schema.dateModified}>December 23, 2026</time>
              </>
            ) : undefined
          }
        />
      </main>
      <SiteFooter config={siteConfig} />
    </>
  );
}
