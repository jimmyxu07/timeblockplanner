// /refund/ — the refund policy: how cancelling works, what gets refunded, and
// where to write when a charge needs a human.
import { SiteFooter, SiteHeader } from "@/components/site/SiteChrome";
import { siteConfig } from "@/lib/site-config";
import type { Route, SiteConfig } from "@/lib/site-config";
import type { PageContent } from "@/lib/content";
import { Doc } from "./Doc";

export default function RefundPage({ route, content, config }: { route: Route; content: PageContent; config: SiteConfig }) {
  void config;
  return (
    <>
      <SiteHeader config={siteConfig} />
      <main id="main">
        <Doc content={content} />
      </main>
      <SiteFooter config={siteConfig} />
    </>
  );
}
