// /contact/ — the form is the page: it sits where the eye lands, with what to
// write about beside it and what we cannot help with beneath that.
import { inline } from "@/components/Layout";
import { SiteFooter, SiteHeader } from "@/components/site/SiteChrome";
import { uiStringsFor } from "@/lib/ui-strings";
import type { PageContent } from "@/lib/content";
import { siteConfig } from "@/lib/site-config";
import type { Route, SiteConfig } from "@/lib/site-config";
import ContactForm from "./ContactForm";
import { prose } from "./prose";
import "./contact.css";

export default function ContactPage({ route, content, config }: { route: Route; content: PageContent; config: SiteConfig }) {
  const t = uiStringsFor(config.language);
  const sections = content.sections ?? [];
  const topics = sections.find((section) => section.id === "what-to-write-about");
  const limits = sections.find((section) => section.id === "what-we-cannot-help-with");
  const rest = sections.filter((section) => section.id !== "what-to-write-about" && section.id !== "what-we-cannot-help-with");
  return (
    <>
      <SiteHeader config={siteConfig} />
      <main id="main">
        <article className="contact">
          <header className="contact-opening">
            <h1>{content.h1 ?? content.title}</h1>
            {content.heroText ? <p className="contact-lead">{inline(content.heroText)}</p> : null}
          </header>
          <div className="contact-row">
            <div className="contact-form-col">
              <ContactForm t={t} />
            </div>
            <div className="contact-aside">
              {topics ? (
                <section id={topics.id} className="contact-topic">
                  <h2>{topics.title}</h2>
                  {topics.body ? <div className="contact-prose">{prose(topics.body)}</div> : null}
                  {topics.items?.length ? (
                    <ul className="contact-topics-list">
                      {topics.items.map((item, itemIndex) => (
                        <li key={itemIndex}>
                          <strong>{item.title}</strong>
                          <span>{inline(item.body)}</span>
                        </li>
                      ))}
                    </ul>
                  ) : null}
                </section>
              ) : null}
              {limits ? (
                <section id={limits.id} className="contact-topic contact-limits">
                  <h2>{limits.title}</h2>
                  {limits.body ? <div className="contact-prose">{prose(limits.body)}</div> : null}
                </section>
              ) : null}
              {rest.map((section) => (
                <section key={section.id} id={section.id} className="contact-topic">
                  <h2>{section.title}</h2>
                  {section.body ? <div className="contact-prose">{prose(section.body)}</div> : null}
                </section>
              ))}
            </div>
          </div>
        </article>
      </main>
      <SiteFooter config={siteConfig} />
    </>
  );
}
