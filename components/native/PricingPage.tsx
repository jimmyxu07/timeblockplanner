// /pricing/ — a conventional pricing page: the plans side by side under a
// monthly/annual toggle, what separates them in one comparison table, the
// billing notes and the questions after. Sections render in the content
// array's order; the table is the section that carries one. The planner is
// free; the paid plans' buttons follow the owner's payment setup and stay a
// "coming soon" state until the payment keys are bound.
import { Faq, Section, inline } from "@/components/Layout";
import { SiteFooter, SiteHeader } from "@/components/site/SiteChrome";
import { uiStringsFor } from "@/lib/ui-strings";
import type { PageContent, PageSection, PageTable } from "@/lib/content";
import { siteConfig } from "@/lib/site-config";
import type { Route, SiteConfig } from "@/lib/site-config";
import PlanCards from "./PlanCards";
import { prose } from "./prose";
import "./pricing.css";

export default function PricingPage({ route, content, config }: { route: Route; content: PageContent; config: SiteConfig }) {
  const t = uiStringsFor(config.language);
  const sections: PageSection[] = content.sections ?? [];
  const faq = content.faq ?? [];
  const freeCta = content.ctas?.[0] ?? { label: "", href: "/" };

  return (
    <>
      <SiteHeader config={siteConfig} />
      <main id="main">
        <div className="pricing">
          <header className="pricing-opening">
            <h1>{content.h1 ?? content.title}</h1>
            {content.heroText ? <p className="pricing-lead">{inline(content.heroText)}</p> : null}
            {freeCta.label ? (
              <p className="pricing-hero-cta">
                <a className="pricing-hero-link" href={freeCta.href}>
                  {freeCta.label}
                </a>
              </p>
            ) : null}
          </header>
          {sections.map((section) => {
            if (section.id === "plans") {
              return (
                <section key={section.id} id={section.id} className="pricing-plans">
                  <h2>{section.title}</h2>
                  {section.body ? <div className="pricing-note-body">{prose(section.body)}</div> : null}
                  <PlanCards t={t} freeCta={{ label: freeCta.label, href: freeCta.href }} />
                </section>
              );
            }
            if (section.table) {
              return <PricingCompare key={section.id} section={section} />;
            }
            return (
              <section key={section.id} id={section.id} className="pricing-note">
                <h2>{section.title}</h2>
                {section.body ? <div className="pricing-note-body">{prose(section.body)}</div> : null}
              </section>
            );
          })}
          {faq.length ? (
            <Section id="faq" title={t.faqTitle}>
              <Faq items={faq} />
            </Section>
          ) : null}
        </div>
      </main>
      <SiteFooter config={siteConfig} />
    </>
  );
}

/** The comparison table: row labels first, then one column per plan family. */
function PricingCompare({ section }: { section: PageSection }) {
  const table: PageTable = section.table as PageTable;
  return (
    <section id={section.id} className="pricing-compare">
      <h2>{section.title}</h2>
      {section.body ? <div className="pricing-note-body">{prose(section.body)}</div> : null}
      <figure className="pricing-table-figure">
        <div className="ss-scroll">
          <table className="pricing-table">
            <caption>{table.caption}</caption>
            <thead>
              <tr>
                <th scope="col" className="pricing-rowhead" aria-label="Plan" />
                {table.columns.map((column) => (
                  <th scope="col" key={column}>
                    {column}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {table.rows.map((row, rowIndex) => (
                <tr key={rowIndex}>
                  <th scope="row">{row.cells[0]}</th>
                  {row.cells.slice(1).map((cell, cellIndex) => (
                    <td key={cellIndex}>{cell}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {table.lastCheckedAt ? (
          <p className="table-checked">
            <time dateTime={table.lastCheckedAt}>{table.lastCheckedAt}</time>
          </p>
        ) : null}
      </figure>
    </section>
  );
}
