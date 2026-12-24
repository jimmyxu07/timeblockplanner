"use client";

// The site's funnel "visit" step (owner request orq_rj8dxe81i7). Mounted once
// in app/layout.tsx beside AnalyticsTags, it records one first-party "visit"
// event per page load — the top of the funnel, collected through the same
// first-party pipe as the kit's page_view (lib/shipsite-events.ts). Nothing
// is fabricated: the event fires only because this page actually loaded.
// Production build only, like AnalyticsTags.tsx; the gate itself lives in
// lib/funnel.ts.
import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { trackEvent } from "@/lib/funnel";

export function FunnelEvents() {
  const pathname = usePathname();

  useEffect(() => {
    trackEvent("visit");
  }, [pathname]);

  return null;
}
