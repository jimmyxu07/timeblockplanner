// /printable/ — a content page for searchers who want a blank, print-ready
// time block sheet to fill in by hand. The planner embedded here is the same
// tool the homepage runs, preset for printing: on this page the print action
// is always live on a valid hour range and sends the sheet to the browser's
// own print dialog — paper or "Save as PDF" from the same dialog. The page's
// words come from content/printable.json, rendered as written; the layout
// follows the /pricing/ family: opening header, the tool, the copy sections.
import { Cards, Faq, Section, inline } from "@/components/Layout";
import { SiteFooter, SiteHeader } from "@/components/site/SiteChrome";
import { uiStringsFor } from "@/lib/ui-strings";
import type { PageContent, PageSection } from "@/lib/content";
import { siteConfig } from "@/lib/site-config";
import type { Route, SiteConfig } from "@/lib/site-config";
import DayPlanner, { type PlannerLabels } from "./DayPlanner";
import { guideFigure, HourRangeCompare } from "./GuideFigures";
import { prose } from "./prose";
import "./printable.css";
import "./guide-figures.css";

export default function PrintablePage({ content, config }: { route: Route; content: PageContent; config: SiteConfig }) {
  const t = uiStringsFor(config.language);
  const sections: PageSection[] = content.sections ?? [];
  const faq = content.faq ?? [];
  const cta = content.ctas?.[0];
  const labels: PlannerLabels = {
    start: t.plannerStartLabel,
    end: t.plannerEndLabel,
    tasks: t.plannerTasksLabel,
    tasksPlaceholder: t.plannerTasksPlaceholder,
    primary: t.plannerAddTasks,
  };

  return (
    <>
      <SiteHeader config={siteConfig} />
      <main id="main">
        <div className="printable">
          <header className="printable-opening">
            <h1>{content.h1 ?? content.title}</h1>
            {content.heroText ? <p className="printable-lead">{inline(content.heroText)}</p> : null}
            {content.dateModified ? (
              <p className="page-updated">
                <time dateTime={content.dateModified}>Last updated {content.dateModified}</time>
              </p>
            ) : null}
            {cta?.label ? (
              <p className="printable-hero-cta">
                <a className="printable-hero-link" href={cta.href}>
                  {cta.label}
                </a>
              </p>
            ) : null}
          </header>
          <section id="tool" className="printable-tool" aria-label={t.plannerToolLabel}>
            <DayPlanner labels={labels} t={t} lang={config.language} printable />
          </section>
          {sections.map((section) => (
            <Section key={section.id} id={section.id} title={section.title} className="printable-section">
              {section.body ? <div className="printable-prose">{prose(section.body)}</div> : null}
              {guideFigure(section.id)}
              {section.items?.length ? (
                <Cards>
                  {section.items.map((item) => (
                    <article key={item.title} className="printable-card">
                      <h3>{item.title}</h3>
                      <p>{inline(item.body)}</p>
                    </article>
                  ))}
                </Cards>
              ) : null}
            </Section>
          ))}
          {faq.length ? (
            <Section id="faq" title={t.faqTitle} className="printable-section">
              <Faq items={faq} />
            </Section>
          ) : null}
          <p className="printable-back">
            <a href="#tool">Add more tasks in the online planner</a>
            {" "}
            <a href="/time-blocking/">Time blocking: the full step-by-step method</a>
            {" "}
            <a href="/printable-time-blocking-planner/">Free printable time blocking planner: the hour grid sheet</a>
          </p>
        </div>
      </main>
      <SiteFooter config={siteConfig} />
    </>
  );
}
