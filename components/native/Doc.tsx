// The document scaffold shared by the legal pages (privacy, terms, cookies,
// refund): one reading column under the site header, each page's own sections
// in the content array's order.
import type { ReactNode } from "react";
import type { PageContent, PageSection } from "@/lib/content";
import { inline } from "@/components/Layout";
import { prose } from "./prose";
import "./doc.css";

export function Doc({
  content,
  meta,
  index = false,
}: {
  content: PageContent;
  meta?: ReactNode;
  index?: boolean;
}) {
  const sections: PageSection[] = content.sections ?? [];
  return (
    <article className="doc">
      <header className="doc-opening">
        <h1>{content.h1 ?? content.title}</h1>
        {content.heroText ? <p className="doc-lead">{inline(content.heroText)}</p> : null}
        {meta ? <p className="doc-meta">{meta}</p> : null}
      </header>
      {index && sections.length > 2 ? (
        <nav className="doc-toc" aria-label="On this page">
          <ul>
            {sections.map((section) => (
              <li key={section.id}>
                <a href={`#${section.id}`}>{section.title}</a>
              </li>
            ))}
          </ul>
        </nav>
      ) : null}
      <div className="doc-body">
        {sections.map((section) => (
          <section key={section.id} id={section.id} className="doc-section">
            <h2>{section.title}</h2>
            {section.body ? <div className="doc-prose">{prose(section.body)}</div> : null}
          </section>
        ))}
      </div>
    </article>
  );
}
