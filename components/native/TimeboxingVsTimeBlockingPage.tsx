// /timeboxing-vs-time-blocking/ — the comparison page for searchers choosing
// between timeboxing and time blocking: what each method means, how they
// differ in practice, worked hourly examples of both, and which to pick when.
// Pure content, no tool, no sign-in, no checkout — in the same family as
// /time-blocking/ and /cal-newport-time-block-planner/: the same header,
// footer, type, palette and section components, and the same guide styles.
// The page's words come from content/timeboxing-vs-time-blocking.json,
// rendered as written; metadata and canonical come from the route contract.
import { Cards, Faq, Section, inline } from "@/components/Layout";
import { SiteFooter, SiteHeader } from "@/components/site/SiteChrome";
import { uiStringsFor } from "@/lib/ui-strings";
import type { PageContent, PageSection } from "@/lib/content";
import { siteConfig } from "@/lib/site-config";
import type { Route, SiteConfig } from "@/lib/site-config";
import { prose } from "./prose";
import "./cal-newport.css";
import "./guide-figures.css";

export default function TimeboxingVsTimeBlockingPage({ route, content, config }: { route: Route; content: PageContent; config: SiteConfig }) {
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
              {" "}
              <a href="/time-blocking/">Time blocking: the full step-by-step method</a>
              {" "}
              <a href="/printable/">Free printable time blocking planner</a>
            </p>
          ) : null}
        </div>
      </main>
      <SiteFooter config={siteConfig} />
    </>
  );
}
