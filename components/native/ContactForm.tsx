"use client";
// The contact form: posts to the site's own Worker, which stores the message
// in D1 and answers whether it was kept. Every state lands in the status line.
import { useState, type FormEvent } from "react";
import type { UiStrings } from "@/lib/ui-strings";

export default function ContactForm({ t }: { t: UiStrings }) {
  const [phase, setPhase] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [note, setNote] = useState("");

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const payload = {
      name: String(data.get("name") ?? ""),
      email: String(data.get("email") ?? ""),
      message: String(data.get("message") ?? ""),
      path: typeof window === "undefined" ? "/contact/" : window.location.pathname,
    };
    setPhase("sending");
    setNote(t.contactSending);
    try {
      const res = await fetch("/api/_site/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const body = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string };
      if (res.ok && body.ok) {
        setPhase("sent");
        setNote(t.contactSent);
        form.reset();
        return;
      }
      setPhase("error");
      setNote(body.error === "rate_limited" ? t.contactRateLimited : t.contactError);
    } catch {
      setPhase("error");
      setNote(t.contactNetwork);
    }
  }

  return (
    <form className="contact-form" data-shipsite-contact data-state={phase} onSubmit={onSubmit}>
      <div className="field">
        <label htmlFor="contact-name">{t.contactNameLabel}</label>
        <input id="contact-name" name="name" type="text" autoComplete="name" maxLength={200} />
      </div>
      <div className="field">
        <label htmlFor="contact-email">{t.contactEmailLabel}</label>
        <input id="contact-email" name="email" type="email" required autoComplete="email" />
      </div>
      <div className="field">
        <label htmlFor="contact-message">{t.contactMessageLabel}</label>
        <textarea id="contact-message" name="message" rows={6} required maxLength={5000} />
      </div>
      <button type="submit" className="btn-primary" disabled={phase === "sending"} aria-busy={phase === "sending"}>
        {phase === "sending" ? t.contactSending : t.contactSend}
      </button>
      <p className="contact-status" data-shipsite-status role="status" aria-live="polite">
        {note}
      </p>
    </form>
  );
}
