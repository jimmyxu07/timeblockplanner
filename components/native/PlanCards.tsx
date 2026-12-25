"use client";

// The plans block on the pricing page: one monthly/annual toggle over the
// pricing contract's ladder — three cards per period, Free shared — with the
// recommended tier marked. Paid checkout stays closed until sign-in and
// payment work. Free first (memory, owner-accounts.md): no buy control
// renders at all while the site launches free, and the coming-soon note is
// said once under the cards, not once per paid card. Words the component
// itself writes come from
// lib/ui-strings; the numbers are the pricing contract's.
import { useEffect, useRef, useState } from "react";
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
  // Which paid card is announcing that its plan is not buyable yet.
  const [soonId, setSoonId] = useState<string | null>(null);
  const soonRef = useRef<HTMLParagraphElement | null>(null);
  const soonTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const announceSoon = (id: string) => {
    setSoonId(id);
    if (soonTimer.current) clearTimeout(soonTimer.current);
    soonTimer.current = setTimeout(() => setSoonId(null), 4000);
  };

  // Move visual focus onto the inline announcement once it mounts.
  useEffect(() => {
    if (soonId) soonRef.current?.focus();
  }, [soonId]);

  useEffect(
    () => () => {
      if (soonTimer.current) clearTimeout(soonTimer.current);
    },
    [],
  );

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
          <li
            key={plan.id}
            className={plan.recommended ? "plan-card plan-card-recommended" : "plan-card"}
            onClick={plan.plan ? () => announceSoon(plan.id) : undefined}
          >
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
                // Free first: nothing to buy today, so a paid tier renders no
                // checkout control. A click on the card answers inline, briefly,
                // with the same coming-soon line; it is not a button.
                soonId === plan.id ? (
                  <p
                    className="plan-soon-inline"
                    role="status"
                    tabIndex={-1}
                    ref={soonRef}
                  >
                    {t.pricingComingSoon}
                  </p>
                ) : null
              ) : (
                <a className="plan-cta" href={freeCta.href}>
                  {freeCta.label}
                </a>
              )}
            </div>
          </li>
        ))}
      </ul>
      {/* Said once, where the visitor decides between the tiers. */}
      <p className="plans-soon">{t.pricingComingSoon}</p>
    </div>
  );
}
