// /printable-time-blocking-planner/ — the paper-first guide: how to use the
// free printable hour grid sheet well, a worked example day, and how to carry
// the finished plan into the online planner. Pure content, no tool, no
// account, no price — in the /cal-newport-time-block-planner/ family: the
// same header, footer, type, palette and section components. The page's words
// come from content/printable-time-blocking-planner.json, rendered as written.
import type { ReactNode } from "react";
import { Cards, Faq, Section, inline } from "@/components/Layout";
import { SiteFooter, SiteHeader } from "@/components/site/SiteChrome";
import { uiStringsFor } from "@/lib/ui-strings";
import type { PageContent, PageSection } from "@/lib/content";
import { siteConfig } from "@/lib/site-config";
import type { Route, SiteConfig } from "@/lib/site-config";
import "./cal-newport.css";

// The copy's blank-line blocks become paragraphs through the prose renderer's
// shape; a block whose every line is a markdown bullet renders as the list it
// is. Words verbatim either way.
function guideProse(text: string): ReactNode {
  return text
    .split(/\n{2,}/)
    .filter((part) => part.trim())
    .map((part, index) => {
      const lines = part.split("\n").filter((line) => line.trim());
      if (lines.length && lines.every((line) => line.trimStart().startsWith("- "))) {
        return (
          <ul key={index}>
            {lines.map((line, itemIndex) => (
              <li key={itemIndex}>{inline(line.trim().slice(2))}</li>
            ))}
          </ul>
        );
      }
      return <p key={index}>{inline(part)}</p>;
    });
}

export default function PrintableTimeBlockingPlannerPage({ route, content, config }: { route: Route; content: PageContent; config: SiteConfig }) {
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
              {section.body ? <div className="calguide-prose">{guideProse(section.body)}</div> : null}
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
              {secondaryCta ? <a href={secondaryCta.href}>{secondaryCta.label}</a> : null}
            </p>
          ) : null}
        </div>
      </main>
      <SiteFooter config={siteConfig} />
    </>
  );
}
