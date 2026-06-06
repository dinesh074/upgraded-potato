import Link from "next/link";
import {
  ArrowLeft,
  Smartphone,
  Download,
  Share2,
  Plus,
  ShieldCheck,
  Check,
} from "lucide-react";

// Where the built APK is hosted. Drop your signed APK at public/downloads/convoy.apk
// or set NEXT_PUBLIC_APK_URL to a CDN link.
const APK_URL = process.env.NEXT_PUBLIC_APK_URL || "/downloads/convoy.apk";

const ANDROID_STEPS = [
  "Tap “Download APK” below.",
  "Open the downloaded convoy.apk file.",
  "If prompted, allow “Install from unknown sources / this source”.",
  "Tap Install, then Open — sign in and you're set.",
];

const IOS_STEPS = [
  "Open this page in Safari.",
  "Tap the Share button.",
  "Choose “Add to Home Screen”.",
  "Tap Add — Convoy installs like a normal app.",
];

export default function DownloadPage() {
  return (
    <main className="min-h-screen">
      <header className="mx-auto flex max-w-4xl items-center justify-between px-6 py-5">
        <Link href="/" className="inline-flex items-center gap-2 text-sm text-muted hover:text-foreground">
          <ArrowLeft className="size-4" /> Back to site
        </Link>
        <Link href="/login" className="text-sm text-primary hover:underline">
          Open in browser
        </Link>
      </header>

      <section className="mx-auto max-w-4xl px-6 pt-8 text-center">
        <span className="inline-flex items-center gap-2 rounded-full border bg-card px-3 py-1 text-xs font-medium text-muted">
          <ShieldCheck className="size-3.5 text-primary" />
          Installs directly — no app store needed
        </span>
        <h1 className="mt-5 text-4xl font-bold tracking-tight">Get the Convoy app</h1>
        <p className="mx-auto mt-3 max-w-xl text-muted">
          Install Convoy straight onto your phone for one-tap access to trips,
          boarding OTP and SOS — distributed directly by your company.
        </p>
      </section>

      <section className="mx-auto grid max-w-4xl gap-6 px-6 py-12 md:grid-cols-2">
        {/* Android */}
        <div className="flex flex-col rounded-2xl border bg-card p-6">
          <div className="flex items-center gap-3">
            <div className="flex size-11 items-center justify-center rounded-xl bg-primary/10">
              <Smartphone className="size-5 text-primary" />
            </div>
            <div>
              <h2 className="font-semibold">Android</h2>
              <p className="text-xs text-muted">APK · Android 7.0+</p>
            </div>
          </div>

          <a
            href={APK_URL}
            download
            className="mt-5 inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground hover:opacity-90"
          >
            <Download className="size-4" /> Download APK
          </a>

          <ol className="mt-6 space-y-3 text-sm">
            {ANDROID_STEPS.map((s, i) => (
              <li key={s} className="flex gap-3">
                <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-background text-xs font-semibold text-primary">
                  {i + 1}
                </span>
                <span className="text-muted">{s}</span>
              </li>
            ))}
          </ol>

          <p className="mt-5 flex items-start gap-2 rounded-lg bg-background p-3 text-xs text-muted">
            <ShieldCheck className="mt-0.5 size-4 shrink-0 text-success" />
            “Unknown sources” is normal for company-distributed apps and can be
            turned off again after installing.
          </p>
        </div>

        {/* iOS */}
        <div className="flex flex-col rounded-2xl border bg-card p-6">
          <div className="flex items-center gap-3">
            <div className="flex size-11 items-center justify-center rounded-xl bg-primary/10">
              <Share2 className="size-5 text-primary" />
            </div>
            <div>
              <h2 className="font-semibold">iPhone &amp; iPad</h2>
              <p className="text-xs text-muted">Add to Home Screen · iOS 16+</p>
            </div>
          </div>

          <div className="mt-5 inline-flex items-center justify-center gap-2 rounded-lg border px-4 py-2.5 text-sm font-medium">
            <Plus className="size-4" /> Add to Home Screen
          </div>

          <ol className="mt-6 space-y-3 text-sm">
            {IOS_STEPS.map((s, i) => (
              <li key={s} className="flex gap-3">
                <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-background text-xs font-semibold text-primary">
                  {i + 1}
                </span>
                <span className="text-muted">{s}</span>
              </li>
            ))}
          </ol>

          <p className="mt-5 flex items-start gap-2 rounded-lg bg-background p-3 text-xs text-muted">
            <Check className="mt-0.5 size-4 shrink-0 text-success" />
            Opens full-screen like a native app, with its own home-screen icon.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-4xl px-6 pb-20 text-center text-sm text-muted">
        Prefer not to install?{" "}
        <Link href="/login" className="text-primary hover:underline">
          Use Convoy in your browser
        </Link>
        .
      </section>
    </main>
  );
}

