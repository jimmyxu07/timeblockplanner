// /time-blocking/ — the P1 definition guide for the general "time blocking"
// search: what the method is, its rules, and the routes into this site's own
// planner, printable sheet and Cal Newport workflow. Pure content, no tool,
// no sign-in, no checkout — in the same family as
// /cal-newport-time-block-planner/: the same header, footer, type, palette
// and section components, and the same guide styles. The page's words come
// from content/time-blocking.json, rendered as written.
import { Cards, Faq, Section, inline } from "@/components/Layout";
import { SiteFooter, SiteHeader } from "@/components/site/SiteChrome";
import { uiStringsFor } from "@/lib/ui-strings";
import type { PageContent, PageSection } from "@/lib/content";
import { siteConfig } from "@/lib/site-config";
import type { Route, SiteConfig } from "@/lib/site-config";
import { guideFigure } from "./GuideFigures";
import { prose } from "./prose";
import "./cal-newport.css";
import "./guide-figures.css";

export default function TimeBlockingPage({ route, content, config }: { route: Route; content: PageContent; config: SiteConfig }) {
  void route;
  const t = uiStringsFor(config.language);
  const sections: PageSection[] = content.sections ?? [];
  const faq = content.faq ?? [];
  const primaryCta = content.ctas?.find((cta) => cta.primary) ?? content.ctas?.[0];
  const secondaryCta = content.ctas?.find((cta) => cta !== primaryCta && !cta.primary);

  return (
    <>
      <SiteHeader config={siteConfig} />
      <main id="main">
        <div className="calguide">
          <header className="calguide-opening">
            <h1>{content.h1 ?? content.title}</h1>
            {content.heroText ? <p className="calguide-lead">{inline(content.heroText)}</p> : null}
            {content.ctas?.length ? (
              <p className="calguide-hero-cta">
                {primaryCta ? (
                  <a className="calguide-hero-link" href={primaryCta.href}>
                    {primaryCta.label}
                  </a>
                ) : null}
                {secondaryCta ? (
                  <a className="calguide-hero-secondary" href={secondaryCta.href}>
                    {secondaryCta.label}
                  </a>
                ) : null}
              </p>
            ) : null}
          </header>
          {sections.map((section) => (
            <Section key={section.id} id={section.id} title={section.title} className="calguide-section">
              {section.body ? <div className="calguide-prose">{prose(section.body)}</div> : null}
              {guideFigure(section.id)}
              {section.items?.length ? (
                <Cards>
                  {section.items.map((item) => (
                    <article key={item.title} className="calguide-card">
                      <h3>{item.title}</h3>
                      <p>{inline(item.body)}</p>
                    </article>
                  ))}
                </Cards>
              ) : null}
            </Section>
          ))}
          {faq.length ? (
            <Section id="faq" title={t.faqTitle} className="calguide-section">
              <Faq items={faq} />
            </Section>
          ) : null}
          {content.dateModified ? (
            <p className="page-updated">
              <time dateTime={content.dateModified}>Last updated {content.dateModified}</time>
            </p>
          ) : null}
          {primaryCta ? (
            <p className="calguide-back">
              <a href={primaryCta.href}>{primaryCta.label}</a>
            </p>
          ) : null}
        </div>
      </main>
      <SiteFooter config={siteConfig} />
    </>
  );
}
