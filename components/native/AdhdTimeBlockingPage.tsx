// /time-blocking-for-adhd/ — a tool variant, not a method essay. The same
// no-signup hour grid as the home planner opens with a short sample day
// already loaded, so a visitor whose attention scatters can edit the next
// block instead of staring at an empty grid. Copy is content/time-blocking-for-adhd.json.
import { Cards, Faq, HeroTool, Section, inline } from "@/components/Layout";
import { SiteFooter, SiteHeader } from "@/components/site/SiteChrome";
import { uiStringsFor } from "@/lib/ui-strings";
import type { PageContent, PageSection, PageTable } from "@/lib/content";
import { siteConfig } from "@/lib/site-config";
import type { Route, SiteConfig } from "@/lib/site-config";
import type { PlannerBlock } from "@/lib/planner";
import DayPlanner, { type PlannerLabels, type PlannerSeed } from "./DayPlanner";
import { guideFigure } from "./GuideFigures";
import { prose } from "./prose";
import "./printable.css";
import "./cal-newport.css";
import "./guide-figures.css";

/** A short executable day: tasks, buffers, and a stop time. Times in minutes from midnight. */
const ADHD_BLOCKS: PlannerBlock[] = [
  { id: "adhd-1", title: "Start: one task", start: 9 * 60, end: 9 * 60 + 25 },
  { id: "adhd-2", title: "Buffer", start: 9 * 60 + 25, end: 9 * 60 + 35 },
  { id: "adhd-3", title: "Deep work", start: 9 * 60 + 35, end: 10 * 60 + 20 },
  { id: "adhd-4", title: "Buffer", start: 10 * 60 + 20, end: 10 * 60 + 35 },
  { id: "adhd-5", title: "Messages, one pass", start: 10 * 60 + 35, end: 11 * 60 },
  { id: "adhd-6", title: "Deep work", start: 11 * 60, end: 11 * 60 + 45 },
  { id: "adhd-7", title: "Lunch and a walk", start: 12 * 60, end: 13 * 60 },
  { id: "adhd-8", title: "Admin, one pile", start: 13 * 60, end: 13 * 60 + 40 },
  { id: "adhd-9", title: "Buffer", start: 13 * 60 + 40, end: 14 * 60 },
  { id: "adhd-10", title: "Meeting or call", start: 14 * 60, end: 14 * 60 + 45 },
  { id: "adhd-11", title: "Buffer", start: 14 * 60 + 45, end: 15 * 60 },
  { id: "adhd-12", title: "Finish the morning task", start: 15 * 60, end: 15 * 60 + 40 },
  { id: "adhd-13", title: "Stop. Tomorrow's first block only", start: 16 * 60, end: 16 * 60 + 15 },
];

const ADHD_SAMPLE: PlannerSeed = { startHour: 8, endHour: 17, blocks: ADHD_BLOCKS };

export default function AdhdTimeBlockingPage({
  content,
  config,
}: {
  route: Route;
  content: PageContent;
  config: SiteConfig;
}) {
  const t = uiStringsFor(config.language);
  const sections: PageSection[] = content.sections ?? [];
  const faq = content.faq ?? [];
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
        <div className="printable adhd-day">
          <HeroTool id="tool" title={content.h1 ?? content.title} intro={content.heroText}>
            <DayPlanner labels={labels} t={t} lang={config.language} seed={ADHD_SAMPLE} />
          </HeroTool>
          {content.dateModified ? (
            <p className="page-updated printable-moved">
              <time dateTime={content.dateModified}>Last updated {content.dateModified}</time>
            </p>
          ) : null}
          {sections.map((section) => (
            <Section key={section.id} id={section.id} title={section.title} className="calguide-section">
              {section.body ? <div className="calguide-prose">{prose(section.body)}</div> : null}
              {section.table ? <SampleTable table={section.table} /> : null}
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
          <Section id="closing" className="ss-closing" band title="Back to today's grid" lead="The sample day is still on the hour grid above. Edit a block, or add your own.">
            <div className="ss-closing-action">
              <a className="ss-primary" href="#tool">{t.plannerAddTasks}</a>
            </div>
          </Section>
        </div>
      </main>
      <SiteFooter config={siteConfig} />
    </>
  );
}

function SampleTable({ table }: { table: PageTable }) {
  return (
    <figure className="example-day">
      <div className="ss-scroll">
        <table>
          <thead>
            <tr>
              {table.columns.map((cell) => (
                <th scope="col" key={cell}>
                  {cell}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {table.rows.map((row, index) => (
              <tr key={index}>
                {row.cells.map((cell, cellIndex) => (
                  <td key={cellIndex}>{inline(cell)}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {table.caption ? <figcaption>{table.caption}</figcaption> : null}
    </figure>
  );
}
