"use client";

// The plans block on the pricing page: one monthly/annual toggle over the
// pricing contract's ladder — three cards per period, Free shared — with the
// recommended tier marked. Paid checkout stays a quiet "coming soon" state
// until /api/pay/status reports the owner's payment keys bound; then the same
// slot becomes that tier's checkout link. Words the component itself writes
// come from lib/ui-strings; the numbers are the pricing contract's.
import { useEffect, useState } from "react";
import type { UiStrings } from "@/lib/ui-strings";

type Period = "month" | "year";

type PlanView = {
  id: string;
  title: string;
  figure: string;
  unit: string;
  terms: string;
  features: string[];
  recommended?: boolean;
  plan?: string;
  cta?: string;
};

export default function PlanCards({
  t,
  freeCta,
}: {
  t: UiStrings;
  freeCta: { label: string; href: string };
}) {
  const [period, setPeriod] = useState<Period>("month");
  // owner-accounts.md, payments: where buying needs sign-in and none works
  // yet, a paid plan's buy control renders from the same readiness (GET
  // /api/auth/config): while sign_in_ready is false the plan shows as coming
  // soon, with no buy control. Both reads must agree before a checkout link
  // appears — pay keys bound AND sign-in ready.
  const [canBuy, setCanBuy] = useState(false);

  useEffect(() => {
    let alive = true;
    Promise.all([
      fetch("/api/pay/status", { headers: { accept: "application/json" }, cache: "no-store" })
        .then((res) => (res.ok ? res.json() : null))
        .catch(() => null),
      fetch("/api/auth/config", { headers: { accept: "application/json" }, cache: "no-store" })
        .then((res) => (res.ok ? res.json() : null))
        .catch(() => null),
    ]).then(([pay, auth]: [{ keysBound?: boolean } | null, { sign_in_ready?: boolean } | null]) => {
      if (alive) setCanBuy(pay?.keysBound === true && auth?.sign_in_ready === true);
    });
    return () => {
      alive = false;
    };
  }, []);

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
        features: plusFeatures,
        recommended: true,
        plan: "plus",
        cta: t.pricingCtaPlus,
      },
      {
        id: "pro",
        title: "Pro",
        figure: "$8",
        unit: t.pricingPerMo,
        terms: t.pricingProMonthlyTerms,
        features: proFeatures,
        plan: "pro",
        cta: t.pricingCtaPro,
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
        cta: t.pricingCtaPlusAnnual,
      },
      {
        id: "pro-annual",
        title: "Pro",
        figure: "$6.67",
        unit: t.pricingPerMo,
        terms: t.pricingProYearlyTerms,
        features: proFeatures,
        plan: "pro-annual",
        cta: t.pricingCtaProAnnual,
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
          <li key={plan.id} className={plan.recommended ? "plan-card plan-card-recommended" : "plan-card"}>
            <h3 className="plan-name">
              {plan.title}
              {plan.recommended ? <span className="plan-badge">{t.pricingRecommended}</span> : null}
            </h3>
            <p className="plan-price">
              <span className="plan-figure">{plan.figure}</span>
              <span className="plan-unit">{plan.unit}</span>
            </p>
            <p className="plan-terms">{plan.terms}</p>
            <ul className="plan-features">
              {plan.features.map((feature) => (
                <li key={feature}>{feature}</li>
              ))}
            </ul>
            <div className="plan-action">
              {plan.plan ? (
                canBuy ? (
                  <a
                    className="plan-cta"
                    href={`/api/pay/checkout?plan=${plan.plan}`}
                    data-shipsite-checkout
                    data-product={plan.plan}
                    data-shipsite-cta
                    data-shipsite-moment="page"
                    data-shipsite-offer={plan.plan}
                  >
                    {plan.cta}
                  </a>
                ) : (
                  <span className="plan-soon">{t.pricingComingSoon}</span>
                )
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
