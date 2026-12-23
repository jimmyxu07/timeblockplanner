// /terms/ — the terms of use as a document: what the service is, your account,
// acceptable use, and liability.
import { SiteFooter, SiteHeader } from "@/components/site/SiteChrome";
import { siteConfig } from "@/lib/site-config";
import type { Route, SiteConfig } from "@/lib/site-config";
import type { PageContent } from "@/lib/content";
import { Doc } from "./Doc";

export default function TermsPage({ route, content, config }: { route: Route; content: PageContent; config: SiteConfig }) {
  void config;
  return (
    <>
      <SiteHeader config={siteConfig} />
      <main id="main">
        <Doc content={content} index />
      </main>
      <SiteFooter config={siteConfig} />
    </>
  );
}
