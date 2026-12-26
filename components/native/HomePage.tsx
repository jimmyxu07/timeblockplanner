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
            {content.dateModified ? (
              <p className="page-updated">
                Last updated{" "}
                <time dateTime={content.dateModified}>
                  {new Date(`${content.dateModified}T00:00:00Z`).toLocaleDateString("en-US", {
                    timeZone: "UTC",
                    year: "numeric",
                    month: "long",
                    day: "numeric",
                  })}
                </time>
              </p>
            ) : null}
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
  if (section.id === "the-method") {
    // The method section carries the planned day-rail drawing
    // (asset plan: /images/method-day-rail.png) beside the cards.
    return (
      <Section id="the-method" title={section.title}>
        <div className="method-grid">
          <div>
            {section.body ? <div className="section-body">{prose(section.body)}</div> : null}
            {section.items?.length ? (
              <Points items={section.items.map((item) => ({ title: item.title, text: item.body }))} />
            ) : null}
          </div>
          <figure className="method-figure">
            <img
              src="/images/method-day-rail.png"
              alt="Abstract illustration of a vertical ruler with colored blocks hung along it"
              width={400}
              height={520}
              loading="lazy"
              decoding="async"
            />
            <figcaption>Hours on a rail, blocks hung on the hours — the way the planner draws a day.</figcaption>
          </figure>
        </div>
      </Section>
    );
  }
  return (
    <Section id={section.id} title={section.title} band={band || undefined}>
      {section.body ? <div className="section-body">{prose(section.body)}</div> : null}
      {section.steps?.length ? (
        <>
          <Points ordered items={section.steps.map((step) => ({ title: step.title, text: step.body }))} />
          <HowItWorksSketch />
          <p className="section-more">
            <a href="/cal-newport-time-block-planner/">Learn the method</a> — the time blocking practice behind this planner, step by step.
          </p>
        </>
      ) : null}
      {section.items?.length ? (
        <Points items={section.items.map((item) => ({ title: item.title, text: item.body }))} />
      ) : null}
      {section.table ? <ExampleTable table={section.table} /> : null}
    </Section>
  );
}

/** The how-it-works sketch: the grid's own look, drawn in code — drag, and the block opens. */
function HowItWorksSketch() {
  return (
    <figure className="how-sketch">
      <svg
        viewBox="0 0 720 168"
        role="img"
        aria-label="Sketch of the planner grid: a deep work block and an email block on the hour rail, and a third block being dragged into place"
      >
        <rect x="1" y="1" width="718" height="166" rx="12" fill="#ffffff" />
        <rect x="34" y="20" width="12" height="128" rx="6" fill="#17594a" />
        <g fill="#516157" font-size="13">
          <text x="24" y="40" text-anchor="end">8</text>
          <text x="24" y="88" text-anchor="end">10</text>
          <text x="24" y="140" text-anchor="end">12</text>
        </g>
        <rect x="58" y="24" width="212" height="34" rx="7" fill="#17594a" />
        <text x="70" y="46" font-size="14" font-weight="700" fill="#f2f5ef">Deep work · 8:00–9:30</text>
        <rect x="58" y="72" width="132" height="28" rx="7" fill="#dce7e0" stroke="#9db0a4" />
        <text x="70" y="91" font-size="13" fill="#1e2a24">Email · 9:30–10:00</text>
        <rect x="58" y="116" width="240" height="30" rx="7" fill="none" stroke="#b26206" strokeWidth="2" strokeDasharray="7 6" />
        <text x="70" y="136" font-size="13" fill="#8a4a05">Lunch · where you drop it</text>
        <path d="M306 152 L342 128" stroke="#b26206" strokeWidth="2" fill="none" />
        <path d="M342 128 l-13 1 8 11 z" fill="#b26206" />
      </svg>
      <figcaption>Drag on the rail: the block opens where you drop it, label and times included.</figcaption>
    </figure>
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
