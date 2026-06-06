import Link from "next/link";
import {
  Car,
  MapPin,
  ShieldAlert,
  KeyRound,
  Wrench,
  Building2,
  CreditCard,
  FileText,
  CalendarClock,
  ShieldCheck,
  ArrowRight,
  Check,
} from "lucide-react";
import { PricingSection } from "./pricing-section";

const YEAR = new Date().getFullYear();

const FEATURES = [
  { icon: Car, title: "Fleet & maintenance", desc: "Vehicles, insurance/PUC/registration expiry and service logs in one place." },
  { icon: MapPin, title: "Movement tracking", desc: "Shift-based rosters with live GPS breadcrumbs for every trip." },
  { icon: KeyRound, title: "Boarding OTP", desc: "Riders verify the right cab with a single-use, expiring OTP." },
  { icon: ShieldAlert, title: "SOS & safety", desc: "One-tap panic alerts to security over WhatsApp with live location." },
  { icon: Wrench, title: "Service reminders", desc: "Automatic alerts before documents expire or service falls due." },
  { icon: Building2, title: "Multi-tenant", desc: "Each corporate gets isolated data, roles and settings." },
];

const STATS = [
  { value: "1-tap", label: "SOS to security" },
  { value: "OTP", label: "verified boarding" },
  { value: "15-day", label: "document expiry alerts" },
  { value: "6 roles", label: "owner → security" },
];

const BILLING = [
  { icon: CreditCard, title: "Transparent per-vehicle billing", desc: "Pay only for active vehicles — retired or inactive ones are never charged." },
  { icon: CalendarClock, title: "Monthly or annual", desc: "Switch cycles anytime. Annual billing saves ~17% (two months free)." },
  { icon: FileText, title: "Automatic GST invoices", desc: "GST-compliant invoices are generated and emailed every billing cycle." },
  { icon: ShieldCheck, title: "Secure payments", desc: "Pay by Card, UPI or NEFT with PCI-compliant processing." },
];

const FAQ = [
  { q: "Are there any setup or onboarding fees?", a: "No. There are no setup fees — you only pay for active vehicles each month." },
  { q: "How is billing calculated?", a: "Per active vehicle, per month. Vehicles marked inactive or retired are excluded automatically." },
  { q: "Do you charge for drivers or riders?", a: "No. Unlimited drivers, employees and rider/driver portal users are included on every plan." },
  { q: "Can I change plans later?", a: "Upgrade or downgrade anytime — changes are prorated on your next invoice." },
  { q: "Do you provide GST invoices?", a: "Yes. GST-compliant tax invoices are issued automatically each cycle for your records." },
  { q: "Which payment methods do you accept?", a: "Credit/debit cards, UPI and NEFT. Annual contracts can also be paid against a PO." },
];

export default function Home() {
  return (
    <main className="min-h-screen">
      {/* Header */}
      <header className="sticky top-0 z-10 border-b bg-background/80 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <Link href="/" className="flex items-center gap-2 text-lg font-semibold">
            <Car className="size-6 text-primary" /> Convoy
          </Link>
          <nav className="hidden items-center gap-6 text-sm text-muted md:flex">
            <a href="#features" className="hover:text-foreground">Features</a>
            <a href="#pricing" className="hover:text-foreground">Pricing</a>
            <a href="#billing" className="hover:text-foreground">Billing</a>
            <a href="#faq" className="hover:text-foreground">FAQ</a>
            <Link href="/download" className="hover:text-foreground">Get the app</Link>
          </nav>
          <div className="flex items-center gap-2 text-sm">
            <Link href="/login" className="rounded-md px-3 py-2 hover:bg-card">
              Log in
            </Link>
            <Link
              href="/signup"
              className="rounded-md bg-primary px-3 py-2 font-medium text-primary-foreground hover:opacity-90"
            >
              Get started
            </Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="mx-auto max-w-6xl px-6 pt-16 pb-10 text-center">
        <span className="inline-flex items-center gap-2 rounded-full border bg-card px-3 py-1 text-xs font-medium text-muted">
          <ShieldCheck className="size-3.5 text-primary" />
          Corporate mobility, managed end-to-end
        </span>
        <h1 className="mx-auto mt-5 max-w-3xl text-4xl font-bold tracking-tight sm:text-5xl">
          Corporate cabs that run on-time, accountable and{" "}
          <span className="text-primary">safe</span>.
        </h1>
        <p className="mx-auto mt-5 max-w-2xl text-lg text-muted">
          Convoy schedules employee commutes, verifies riders with OTP, keeps
          vehicles road-legal, and escalates SOS to security — all from one
          multi-tenant dashboard plus rider and driver portals.
        </p>
        <div className="mt-8 flex items-center justify-center gap-3">
          <Link
            href="/signup"
            className="inline-flex items-center gap-2 rounded-lg bg-primary px-5 py-3 font-medium text-primary-foreground hover:opacity-90"
          >
            Create your workspace <ArrowRight className="size-4" />
          </Link>
          <a href="#pricing" className="rounded-lg border px-5 py-3 font-medium hover:bg-card">
            View pricing
          </a>
        </div>
        <p className="mt-4 text-sm text-muted">
          Per-vehicle pricing · GST invoices · Cancel anytime
        </p>
      </section>

      {/* Stats band */}
      <section className="mx-auto max-w-6xl px-6 pb-16">
        <div className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl border bg-border md:grid-cols-4">
          {STATS.map((s) => (
            <div key={s.label} className="bg-card p-6 text-center">
              <div className="text-2xl font-bold text-primary">{s.value}</div>
              <div className="mt-1 text-sm text-muted">{s.label}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Features */}
      <section id="features" className="mx-auto max-w-6xl scroll-mt-20 px-6 pb-20">
        <div className="text-center">
          <span className="text-sm font-medium text-primary">Platform</span>
          <h2 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">
            Everything your mobility desk needs
          </h2>
        </div>
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((f) => (
            <div key={f.title} className="rounded-xl border bg-card p-5">
              <f.icon className="size-6 text-primary" />
              <h3 className="mt-3 font-semibold">{f.title}</h3>
              <p className="mt-1 text-sm text-muted">{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Pricing */}
      <PricingSection />

      {/* Billing */}
      <section id="billing" className="scroll-mt-20 border-y bg-card/40">
        <div className="mx-auto max-w-6xl px-6 py-20">
          <div className="text-center">
            <span className="text-sm font-medium text-primary">Billing</span>
            <h2 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">
              Billing, simplified
            </h2>
            <p className="mx-auto mt-3 max-w-2xl text-muted">
              Predictable costs, clean paperwork and no surprises — built for
              finance and procurement teams.
            </p>
          </div>
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {BILLING.map((b) => (
              <div key={b.title} className="rounded-xl border bg-card p-5">
                <div className="flex size-10 items-center justify-center rounded-lg bg-primary/10">
                  <b.icon className="size-5 text-primary" />
                </div>
                <h3 className="mt-4 font-semibold">{b.title}</h3>
                <p className="mt-1 text-sm text-muted">{b.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="mx-auto max-w-4xl scroll-mt-20 px-6 py-20">
        <div className="text-center">
          <span className="text-sm font-medium text-primary">FAQ</span>
          <h2 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">
            Billing questions, answered
          </h2>
        </div>
        <div className="mt-10 divide-y rounded-2xl border bg-card">
          {FAQ.map((item) => (
            <div key={item.q} className="p-6">
              <div className="flex items-start gap-3">
                <Check className="mt-0.5 size-5 shrink-0 text-success" />
                <div>
                  <h3 className="font-semibold">{item.q}</h3>
                  <p className="mt-1 text-sm text-muted">{item.a}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* CTA band */}
      <section className="mx-auto max-w-6xl px-6 pb-20">
        <div className="rounded-2xl border bg-primary px-8 py-12 text-center text-primary-foreground">
          <h2 className="text-3xl font-bold tracking-tight">Ready to move your fleet?</h2>
          <p className="mx-auto mt-3 max-w-xl opacity-90">
            Spin up an isolated workspace in minutes and invite your operations,
            drivers and security teams.
          </p>
          <div className="mt-7 flex items-center justify-center gap-3">
            <Link
              href="/signup"
              className="inline-flex items-center gap-2 rounded-lg bg-primary-foreground px-5 py-3 font-medium text-primary hover:opacity-90"
            >
              Create your workspace <ArrowRight className="size-4" />
            </Link>
            <a
              href="mailto:sales@convoy.app?subject=Convoy%20demo"
              className="rounded-lg border border-primary-foreground/40 px-5 py-3 font-medium hover:bg-primary-foreground/10"
            >
              Talk to sales
            </a>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-6 py-8 text-sm text-muted sm:flex-row">
          <div className="flex items-center gap-2 font-semibold text-foreground">
            <Car className="size-5 text-primary" /> Convoy
          </div>
          <nav className="flex items-center gap-5">
            <a href="#features" className="hover:text-foreground">Features</a>
            <a href="#pricing" className="hover:text-foreground">Pricing</a>
            <a href="#faq" className="hover:text-foreground">FAQ</a>
            <Link href="/download" className="hover:text-foreground">Get the app</Link>
            <a href="mailto:sales@convoy.app" className="hover:text-foreground">Contact</a>
          </nav>
          <p>© {YEAR} Convoy. Built for corporate mobility teams.</p>
        </div>
      </footer>
    </main>
  );
}

