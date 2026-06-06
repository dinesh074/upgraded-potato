"use client";

import { useState } from "react";
import Link from "next/link";
import { Check } from "lucide-react";

type Plan = {
  name: string;
  blurb: string;
  monthly: number | null; // null → custom / contact sales
  cta: string;
  href: string;
  features: string[];
  highlighted?: boolean;
};

const PLANS: Plan[] = [
  {
    name: "Starter",
    blurb: "For small in-house fleets getting organised.",
    monthly: 499,
    cta: "Get started",
    href: "/signup",
    features: [
      "Up to 25 vehicles",
      "Fleet, drivers & employee directory",
      "Document-expiry reminders",
      "Maintenance & service logs",
      "Email support",
    ],
  },
  {
    name: "Growth",
    blurb: "Everything an operations team needs to run daily movement.",
    monthly: 899,
    cta: "Get started",
    href: "/signup",
    highlighted: true,
    features: [
      "Up to 150 vehicles",
      "Everything in Starter, plus:",
      "Trip rostering & shift planning",
      "Boarding OTP + WhatsApp alerts",
      "SOS & safety console",
      "Rider & driver mobile portals",
      "Vendor & billing management",
      "Priority support",
    ],
  },
  {
    name: "Enterprise",
    blurb: "For large, multi-site mobility programs with strict SLAs.",
    monthly: null,
    cta: "Contact sales",
    href: "mailto:sales@convoy.app?subject=Convoy%20Enterprise",
    features: [
      "Unlimited vehicles",
      "Everything in Growth, plus:",
      "Live GPS tracking & route replay",
      "Night-shift / female-safety rules",
      "SSO, audit exports & data residency",
      "Automated SMS/WhatsApp provider",
      "Dedicated success manager & SLA",
    ],
  },
];

function annualPerMonth(monthly: number) {
  // ~2 months free on annual billing
  return Math.round((monthly * 10) / 12);
}

export function PricingSection() {
  const [annual, setAnnual] = useState(true);

  return (
    <section id="pricing" className="mx-auto max-w-6xl scroll-mt-20 px-6 py-20">
      <div className="text-center">
        <span className="text-sm font-medium text-primary">Pricing</span>
        <h2 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">
          Simple, per-vehicle pricing
        </h2>
        <p className="mx-auto mt-3 max-w-2xl text-muted">
          Pay only for active vehicles. Unlimited drivers, employees and portal
          users on every plan. No setup fees.
        </p>
      </div>

      {/* Billing cycle toggle */}
      <div className="mt-8 flex items-center justify-center">
        <div className="inline-flex items-center rounded-full border bg-card p-1 text-sm">
          <button
            type="button"
            onClick={() => setAnnual(false)}
            className={
              annual
                ? "rounded-full px-4 py-1.5 text-muted"
                : "rounded-full bg-primary px-4 py-1.5 font-medium text-primary-foreground"
            }
          >
            Monthly
          </button>
          <button
            type="button"
            onClick={() => setAnnual(true)}
            className={
              annual
                ? "flex items-center gap-2 rounded-full bg-primary px-4 py-1.5 font-medium text-primary-foreground"
                : "flex items-center gap-2 rounded-full px-4 py-1.5 text-muted"
            }
          >
            Annual
            <span
              className={
                annual
                  ? "rounded-full bg-primary-foreground/20 px-2 py-0.5 text-xs"
                  : "rounded-full bg-success/10 px-2 py-0.5 text-xs text-success"
              }
            >
              Save 17%
            </span>
          </button>
        </div>
      </div>

      <div className="mt-10 grid gap-6 lg:grid-cols-3">
        {PLANS.map((plan) => {
          const price =
            plan.monthly === null
              ? null
              : annual
                ? annualPerMonth(plan.monthly)
                : plan.monthly;

          return (
            <div
              key={plan.name}
              className={
                "relative flex flex-col rounded-2xl border bg-card p-6 " +
                (plan.highlighted
                  ? "border-primary shadow-lg ring-1 ring-primary/20"
                  : "")
              }
            >
              {plan.highlighted && (
                <span className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-primary px-3 py-1 text-xs font-medium text-primary-foreground">
                  Most popular
                </span>
              )}

              <h3 className="text-lg font-semibold">{plan.name}</h3>
              <p className="mt-1 min-h-10 text-sm text-muted">{plan.blurb}</p>

              <div className="mt-5 flex items-baseline gap-1">
                {price === null ? (
                  <span className="text-3xl font-bold">Custom</span>
                ) : (
                  <>
                    <span className="text-4xl font-bold">
                      ₹{price.toLocaleString("en-IN")}
                    </span>
                    <span className="text-sm text-muted">/vehicle/mo</span>
                  </>
                )}
              </div>
              <p className="mt-1 h-4 text-xs text-muted">
                {price !== null && annual ? "billed annually" : "\u00A0"}
              </p>

              <Link
                href={plan.href}
                className={
                  "mt-5 rounded-lg px-4 py-2.5 text-center text-sm font-medium " +
                  (plan.highlighted
                    ? "bg-primary text-primary-foreground hover:opacity-90"
                    : "border hover:bg-background")
                }
              >
                {plan.cta}
              </Link>

              <ul className="mt-6 space-y-3 text-sm">
                {plan.features.map((f) => (
                  <li key={f} className="flex gap-2">
                    <Check className="mt-0.5 size-4 shrink-0 text-success" />
                    <span
                      className={
                        f.endsWith("plus:") ? "font-medium" : "text-muted"
                      }
                    >
                      {f}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </div>

      <p className="mt-8 text-center text-sm text-muted">
        No setup fees · GST invoices · Cancel anytime
      </p>
    </section>
  );
}

