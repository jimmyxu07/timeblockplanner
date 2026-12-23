// / — the tool page: the day planner fills the first screen; the sections
// below follow the plan's order: how-it-works, where-your-plan-lives,
// example-day, the-method, export, faq, closing.
import { Faq, HeroTool, inline, Points, Section } from "@/components/Layout";
import { SiteFooter, SiteHeader } from "@/components/site/SiteChrome";
import { uiStringsFor, type UiStrings } from "@/lib/ui-strings";
import type { PageContent, PageSection, PageTable } from "@/lib/content";
import { siteConfig } from "@/lib/site-config";
import type { Route, SiteConfig } from "@/lib/site-config";
import DayPlanner from "./DayPlanner";
import { prose } from "./prose";

export default function HomePage({ route, content, config }: { route: Route; content: PageContent; config: SiteConfig }) {
  const t = uiStringsFor(config.language);
  const sections = content.sections;
  const faq = content.faq ?? [];
  const closing = sections.find((section) => section.id === "closing");
  const before = sections.filter((section) => section.id !== "closing");
  return (
    <>
      <SiteHeader config={siteConfig} />
      <main id="main">
        <HeroTool title={content.h1} intro={content.heroText}>
          <DayPlanner
            labels={{
              start: t.plannerStartLabel,
              end: t.plannerEndLabel,
              tasks: t.plannerTasksLabel,
              tasksPlaceholder: t.plannerTasksPlaceholder,
              primary: t.plannerAddTasks,
            }}
            t={t}
            lang={config.language}
          />
        </HeroTool>
        {before.map((section) => (
          <HomePageSection key={section.id} section={section} />
        ))}
        {faq.length ? (
          <Section id="faq" title={t.faqTitle}>
            <Faq items={faq} />
          </Section>
        ) : null}
        {closing ? (
          <Section id="closing" title={closing.title} band level={2} className="ss-closing">
            <div className="ss-closing-action ss-closing-prose">{prose(closing.body)}</div>
          </Section>
        ) : null}
      </main>
      <SiteFooter config={siteConfig} />
    </>
  );
}

/** One content section, mapped onto the kit: prose, then steps or points, then a table. */
function HomePageSection({ section }: { section: PageSection }) {
  const band = section.id === "example-day";
  return (
    <Section id={section.id} title={section.title} band={band || undefined}>
      {section.body ? <div className="section-body">{prose(section.body)}</div> : null}
      {section.steps?.length ? (
        <Points ordered items={section.steps.map((step) => ({ title: step.title, text: step.body }))} />
      ) : null}
      {section.items?.length ? (
        <Points items={section.items.map((item) => ({ title: item.title, text: item.body }))} />
      ) : null}
      {section.table ? <ExampleTable table={section.table} /> : null}
    </Section>
  );
}

/** The example day: a real table on a paper surface, scrollable on a phone. */
function ExampleTable({ table }: { table: PageTable }) {
  return (
    <figure className="example-day">
      <div className="ss-scroll">
        <table>
          <thead>
            <tr>{table.columns.map((cell) => <th scope="col" key={cell}>{cell}</th>)}</tr>
          </thead>
          <tbody>
            {table.rows.map((row, index) => (
              <tr key={index}>{row.cells.map((cell, cellIndex) => <td key={cellIndex}>{inline(cell)}</td>)}</tr>
            ))}
          </tbody>
        </table>
      </div>
      {table.caption ? <figcaption>{table.caption}</figcaption> : null}
      {table.lastCheckedAt ? (
        <p className="table-checked">
          <time dateTime={table.lastCheckedAt}>{table.lastCheckedAt}</time>
        </p>
      ) : null}
    </figure>
  );
}
