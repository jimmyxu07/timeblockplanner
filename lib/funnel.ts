// The site's funnel steps (owner request orq_rj8dxe81i7): one first-party
// record per real visitor step, sent through the same first-party pipe the
// site's measurement kit already uses (POST /api/_site/events — see
// lib/shipsite-events.ts, which supplies the dedupe, the DNT check and the
// delivery). No event is ever invented: only code paths a real visitor
// actually walks call trackEvent.
//
// Gated on the production build exactly like components/site/AnalyticsTags.tsx:
// the preview build records nothing, so QA's probes never enter the numbers.
import { track } from "@/lib/shipsite-events";

/** The funnel, in the order a visitor walks it. */
export type FunnelStep =
  | "visit"
  | "tool_started"
  | "result_seen"
  | "plan_card_seen"
  | "buy_click"
  | "checkout_started"
  | "purchase";

const isProductionBuild = process.env.NEXT_PUBLIC_BUILD_ENV === "production";

/**
 * Record one funnel step. Safe to call from any client component; a call on a
 * non-production build is a no-op, and repeats within the kit's dedupe window
 * collapse to one record.
 */
export function trackEvent(name: FunnelStep, props: Record<string, unknown> = {}): void {
  if (!isProductionBuild) return;
  track(name, props);
}
