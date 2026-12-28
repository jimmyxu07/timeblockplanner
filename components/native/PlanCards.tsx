"use client";

// The plans block on the pricing page: one monthly/annual toggle over the
// pricing contract's ladder — three cards per period, Free shared — with the
// recommended tier marked. Paid checkout stays closed until sign-in and
// payment work. Free first (memory, owner-accounts.md): no buy control
// renders at all while the site launches free; each paid tier shows its
// coming-soon state as quiet text in the CTA slot — the card carries no
// click behaviour, so its description never reads as a button. Words the
// component itself writes come from
// lib/ui-strings; the numbers are the pricing contract's.
import { useState } from "react";
import type { UiStrings } from "@/lib/ui-strings";

type Period = "month" | "year";

type PlanView = {
  id: string;
  title: string;
  figure: string;
  unit: string;
  terms: string;
  termsRest?: string;
  features: string[];
  recommended?: boolean;
  plan?: string;
};

export default function PlanCards({
  t,
  freeCta,
}: {
  t: UiStrings;
  freeCta: { label: string; href: string };
}) {
  const [period, setPeriod] = useState<Period>("month");

  const plusFeatures = ["3 devices", "365 days of plan history", "20 premium templates per month"];
  const proFeatures = ["10 devices", "3650 days of plan history", "200 premium templates per month"];
  const freeFeatures = ["The full planner", "Print, save as PDF, export .ics", "Plans saved in your browser, no signup"];

  const views: Record<Period, PlanView[]> = {
    month: [
      { id: "free", title: "Free", figure: "$0", unit: t.pricingPerMo, terms: t.pricingForever, features: freeFeatures },
      {
        id: "plus",
        title: "Plus",
        figure: "$1",
        unit: t.pricingFirstMonth,
        terms: t.pricingIntroTerms,
        termsRest: t.pricingIntroTermsRest,
        features: plusFeatures,
        recommended: true,
        plan: "plus",
      },
      {
        id: "pro",
        title: "Pro",
        figure: "$8",
        unit: t.pricingPerMo,
        terms: t.pricingProMonthlyTerms,
        features: proFeatures,
        plan: "pro",
      },
    ],
    year: [
      { id: "free", title: "Free", figure: "$0", unit: t.pricingPerMo, terms: t.pricingForever, features: freeFeatures },
      {
        id: "plus-annual",
        title: "Plus",
        figure: "$3.33",
        unit: t.pricingPerMo,
        terms: t.pricingPlusYearlyTerms,
        features: plusFeatures,
        recommended: true,
        plan: "plus-annual",
      },
      {
        id: "pro-annual",
        title: "Pro",
        figure: "$6.67",
        unit: t.pricingPerMo,
        terms: t.pricingProYearlyTerms,
        features: proFeatures,
        plan: "pro-annual",
      },
    ],
  };

  return (
    <div className="plans">
      <div className="plan-toggle" role="group" aria-label={t.pricingBillingLabel}>
        <button type="button" aria-pressed={period === "month"} onClick={() => setPeriod("month")}>
          {t.pricingMonthly}
        </button>
        <button type="button" aria-pressed={period === "year"} onClick={() => setPeriod("year")}>
          {t.pricingYearly}
        </button>
      </div>
      <ul className="plan-cards">
        {views[period].map((plan) => (
          <li
            key={plan.id}
            className={plan.recommended ? "plan-card plan-card-recommended" : "plan-card"}
          >
            <h3 className="plan-name">
              {plan.title}
              {plan.recommended ? <span className="plan-badge">{t.pricingRecommended}</span> : null}
            </h3>
            <p className="plan-price">
              <span className="plan-figure">{plan.figure}</span>
              <span className="plan-unit">{plan.unit}</span>
            </p>
            <p className="plan-terms">
              <strong>{plan.terms}</strong>
              {plan.termsRest ? <span className="plan-terms-rest">{plan.termsRest}</span> : null}
            </p>
            <ul className="plan-features">
              {plan.features.map((feature) => (
                <li key={feature}>{feature}</li>
              ))}
            </ul>
            <div className="plan-action">
              {plan.plan ? (
                // Free first: nothing to buy today, so a paid tier renders no
                // checkout control — its slot is the coming-soon state: quiet
                // text, no click behaviour, visible without being clicked.
                <p className="plan-soon">{t.pricingComingSoon}</p>
              ) : (
                <a className="plan-cta" href={freeCta.href}>
                  {freeCta.label}
                </a>
              )}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
