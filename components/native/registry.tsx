import type { ComponentType } from "react";

import type { Route, SiteConfig } from "../../lib/site-config";

import type { PageContent } from "../../lib/content";

import HomePage from "./HomePage";
import ContactPage from "./ContactPage";
import CookiesPage from "./CookiesPage";
import PricingPage from "./PricingPage";
import PrivacyPage from "./PrivacyPage";
import RefundPage from "./RefundPage";
import TermsPage from "./TermsPage";
import CalNewportPage from "./CalNewportPage";
import PrintablePage from "./PrintablePage";
import PrintableTimeBlockingPlannerPage from "./PrintableTimeBlockingPlannerPage";
import TimeBlockingPage from "./TimeBlockingPage";
import AdhdTimeBlockingPage from "./AdhdTimeBlockingPage";
import TimeboxingVsTimeBlockingPage from "./TimeboxingVsTimeBlockingPage";

// AUTO-COMPOSED by the per-route native authoring pass — entries are
// merged per route from each accepted patch; hand edits are overwritten.
// An unregistered route renders the deterministic composition.

export type NativeRouteProps = {
  route: Route;
  content: PageContent;
  config: SiteConfig;
};

export const nativeRoutes: Record<string, ComponentType<NativeRouteProps>> = {
  "/": HomePage,
  "/cal-newport-time-block-planner/": CalNewportPage,
  "/contact/": ContactPage,
  "/cookies/": CookiesPage,
  "/pricing/": PricingPage,
  "/printable/": PrintablePage,
  "/printable-time-blocking-planner/": PrintableTimeBlockingPlannerPage,
  "/time-blocking/": TimeBlockingPage,
  "/time-blocking-for-adhd/": AdhdTimeBlockingPage,
  "/timeboxing-vs-time-blocking/": TimeboxingVsTimeBlockingPage,
  "/privacy/": PrivacyPage,
  "/refund/": RefundPage,
  "/terms/": TermsPage,
};

