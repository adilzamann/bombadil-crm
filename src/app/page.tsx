import Link from "next/link";
import {
  ArrowRight,
  Database,
  FlaskConical,
  Github,
  Layers,
  ShieldCheck,
} from "lucide-react";

const principles = [
  {
    title: "One source of truth",
    description:
      "Every button runs a pure function that validates the rules first. If something is invalid, nothing changes and you get a clear error toast.",
    icon: ShieldCheck,
  },
  {
    title: "Nothing to install",
    description:
      "There is no backend and no account. Your data lives in this browser's localStorage and can be reset to the demo seed at any time.",
    icon: Database,
  },
  {
    title: "Built to be broken",
    description:
      "The Bug Lab can inject realistic faults, so you can watch Antithesis Bombadil find them with property-based browser testing.",
    icon: FlaskConical,
  },
];

export default function HomePage() {
  return (
    <div className="flex min-h-screen flex-col bg-zinc-50">
      <header className="sticky top-0 z-20 border-b border-zinc-200 bg-white/90 backdrop-blur">
        <div className="mx-auto flex h-14 w-full max-w-6xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
          <Link
            href="/"
            aria-label="MiniCRM home"
            className="flex min-w-0 items-center gap-2.5"
          >
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-zinc-900 text-white">
              <Layers className="h-4 w-4" />
            </span>
            <span className="min-w-0 leading-tight">
              <span className="block truncate text-sm font-semibold tracking-tight text-zinc-900">
                MiniCRM
              </span>
              <span className="block truncate text-[11px] text-zinc-500">
                Bombadil Testbed
              </span>
            </span>
          </Link>
          <Link
            href="/dashboard"
            data-testid="landing-header-enter-crm"
            className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-zinc-900 px-3 py-2 text-xs font-medium text-white transition hover:bg-zinc-700 sm:text-sm"
          >
            Enter the CRM
            <ArrowRight className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
          </Link>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
        <div className="space-y-8">
          {/* Hero */}
          <section className="relative overflow-hidden rounded-2xl border border-zinc-200 bg-white p-6 sm:p-10">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-20 -top-24 h-64 w-64 rounded-full bg-zinc-100 blur-3xl"
            />
            <div className="relative max-w-2xl">
              <h1 className="text-3xl font-semibold tracking-tight text-zinc-900 sm:text-4xl">
                A tiny CRM you can click through — and try to break.
              </h1>
              <p className="mt-4 text-sm leading-6 text-zinc-600 sm:text-base">
                MiniCRM is a beginner-friendly CRM demo for contacts, companies,
                deals, and activities. It also doubles as a realistic target for{" "}
                <span className="font-medium text-zinc-900">
                  Antithesis Bombadil
                </span>
                , a property-based browser tester that hammers the app with
                random clicks, typing, resizes, reloads, and keyboard shortcuts
                while checking the rules that must always hold.
              </p>

              <div className="mt-6 flex flex-col gap-2 sm:flex-row">
                <Link
                  href="/dashboard"
                  data-testid="landing-enter-crm"
                  className="inline-flex items-center justify-center gap-2 rounded-lg bg-zinc-900 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-zinc-700"
                >
                  Enter the CRM
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/bombadil"
                  data-testid="landing-open-lab"
                  className="inline-flex items-center justify-center gap-2 rounded-lg border border-zinc-200 bg-white px-4 py-2.5 text-sm font-medium text-zinc-700 transition hover:border-zinc-300 hover:bg-zinc-50"
                >
                  <FlaskConical className="h-4 w-4" />
                  Explore the Bombadil Lab
                </Link>
              </div>

              <p className="mt-3 text-xs text-zinc-500">
                No sign-up, no backend. Your data stays in this browser.
              </p>
            </div>
          </section>

          {/* Principles */}
          <section aria-labelledby="how-heading">
            <h2
              id="how-heading"
              className="text-lg font-semibold tracking-tight text-zinc-900"
            >
              How it works
            </h2>
            <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-3">
              {principles.map((principle) => {
                const Icon = principle.icon;
                return (
                  <div
                    key={principle.title}
                    className="rounded-xl border border-zinc-200 bg-white p-5"
                  >
                    <Icon className="h-5 w-5 text-zinc-500" />
                    <h3 className="mt-3 text-sm font-semibold text-zinc-900">
                      {principle.title}
                    </h3>
                    <p className="mt-1.5 text-xs leading-5 text-zinc-600">
                      {principle.description}
                    </p>
                  </div>
                );
              })}
            </div>
          </section>

          <footer className="flex items-center justify-center border-t border-zinc-200 pt-6">
            <a
              href="https://github.com/adilzamann/bombadil-crm"
              target="_blank"
              rel="noreferrer noopener"
              aria-label="View MiniCRM on GitHub"
              data-testid="landing-github-link"
              className="flex h-10 w-10 items-center justify-center rounded-full border border-zinc-200 bg-white text-zinc-600 transition hover:border-zinc-300 hover:text-zinc-900"
            >
              <Github className="h-5 w-5" />
            </a>
          </footer>
        </div>
      </main>
    </div>
  );
}
