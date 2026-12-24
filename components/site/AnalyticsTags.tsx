// The owner's analytics tags (lib/site-config.json → analyticsTags), loaded on
// the production build only. Renders nothing: a useEffect on the client reads
// the config and appends each configured vendor's bootstrap to document.head.
// Every vendor bootstrap is written as ordinary code in the effect — never as
// inline script text — so no script needs an inline allowance in the CSP.
// The tag ids themselves are the owner's public identifiers: they live only in
// the config this file reads, never here.
"use client";

import { useEffect } from "react";
import { siteConfig } from "@/lib/site-config";

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
    clarity?: ((...args: unknown[]) => void) & { q?: unknown[] };
  }
}

const production = process.env.NEXT_PUBLIC_BUILD_ENV === "production";

export function AnalyticsTags() {
  useEffect(() => {
    if (!production) return;
    const tags = siteConfig.analyticsTags;
    if (!tags || typeof tags !== "object") return;

    // React StrictMode runs effects twice in development; a remount must not
    // append a second copy of a tag the page already carries.
    const head = document.head;
    const srcPresent = (src: string) =>
      Array.from(head.querySelectorAll("script[src]")).some(
        (el) => (el as HTMLScriptElement).src === src,
      );
    const added: HTMLScriptElement[] = [];
    const add = (src: string, attrs: Record<string, string>, defer = false) => {
      if (srcPresent(src)) return;
      const el = document.createElement("script");
      el.src = src;
      if (defer) el.defer = true;
      else el.async = true;
      for (const [name, value] of Object.entries(attrs)) el.setAttribute(name, value);
      head.appendChild(el);
      added.push(el);
    };

    // GA4: the dataLayer bootstrap runs first, then the gtag.js loader.
    if (typeof tags.ga4 === "string" && tags.ga4) {
      window.dataLayer = window.dataLayer || [];
      window.gtag = function gtag() {
        window.dataLayer!.push(arguments);
      };
      window.gtag("js", new Date());
      window.gtag("config", tags.ga4);
      add(`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(tags.ga4)}`, {});
    }

    // Microsoft Clarity: the queue bootstrap, then the per-project loader.
    if (typeof tags.clarity === "string" && tags.clarity) {
      window.clarity =
        window.clarity ||
        function clarity(...args: unknown[]) {
          (window.clarity!.q = window.clarity!.q || []).push(args);
        };
      window.clarity.q = window.clarity.q || [];
      add(`https://www.clarity.ms/tag/${encodeURIComponent(tags.clarity)}`, {});
    }

    // Google Tag Manager: the gtm.start event, then the container loader.
    if (typeof tags.gtm === "string" && tags.gtm) {
      window.dataLayer = window.dataLayer || [];
      window.dataLayer.push({ "gtm.start": Date.now(), event: "gtm.js" });
      add(`https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(tags.gtm)}`, {});
    }

    // Cloudflare Web Analytics: the beacon carries the token in an attribute.
    if (typeof tags.cloudflare === "string" && tags.cloudflare) {
      add("https://static.cloudflareinsights.com/beacon.min.js", {
        "data-cf-beacon": JSON.stringify({ token: tags.cloudflare }),
      }, true);
    }

    // Plausible: src comes from the config (never written here); only https.
    const plausible = tags.plausible;
    if (plausible && typeof plausible.src === "string" && plausible.src) {
      try {
        if (new URL(plausible.src).protocol !== "https:") {
          throw new Error("plausible-src-not-https");
        }
        add(plausible.src, { "data-domain": plausible.domain ?? "" }, true);
      } catch {
        // An invalid address simply loads nothing.
      }
    }

    return () => {
      for (const el of added) el.remove();
    };
  }, []);

  return null;
}
