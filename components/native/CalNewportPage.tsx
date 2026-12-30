// /cal-newport-time-block-planner/ — the guide for searchers who arrive from
// "Cal Newport time block planner": the method's rules, a worked example day,
// and one click into the site's own planner. Pure content, no tool, no
// sign-in, no checkout — in the /pricing/–/printable/ family: the same
// header, footer, type and section components. The page's words come from
// content/cal-newport-time-block-planner.json, rendered as written.
import { Cards, Faq, Section, inline } from "@/components/Layout";
import { SiteFooter, SiteHeader } from "@/components/site/SiteChrome";
import { uiStringsFor } from "@/lib/ui-strings";
import type { PageContent, PageSection } from "@/lib/content";
import { siteConfig } from "@/lib/site-config";
import type { Route, SiteConfig } from "@/lib/site-config";
import { guideFigure, PaperOrScreen } from "./GuideFigures";
import { prose } from "./prose";
import "./cal-newport.css";
import "./guide-figures.css";

export default function CalNewportPage({ route, content, config }: { route: Route; content: PageContent; config: SiteConfig }) {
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
          {primaryCta ? (
            <p className="calguide-back">
              <a href={primaryCta.href}>{primaryCta.label}</a>
              {" "}
              <a href="/time-blocking/">Time blocking: the full step-by-step method</a>
              {" "}
              <a href="/printable-time-blocking-planner/">Free printable time blocking planner</a>
              {" "}
              <a href="/time-blocking-for-adhd/">Time blocking for an ADHD day</a>
            </p>
          ) : null}
        </div>
      </main>
      <SiteFooter config={siteConfig} />
    </>
  );
}
