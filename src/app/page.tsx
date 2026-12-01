import Link from "next/link";
import {
  ArrowRight,
  Briefcase,
  Building2,
  CheckSquare,
  Database,
  FlaskConical,
  Gauge,
  Layers,
  MousePointerClick,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react";

const crmSections = [
  {
    href: "/dashboard",
    label: "Dashboard",
    description:
      "Live pipeline value, win/loss totals, stage breakdowns, and recent activity — all derived from one state tree.",
    icon: Gauge,
    testId: "landing-section-dashboard",
  },
  {
    href: "/contacts",
    label: "Contacts",
    description:
      "People with unique emails, optional company links, search, filters, and a detail view.",
    icon: Users,
    testId: "landing-section-contacts",
  },
  {
    href: "/companies",
    label: "Companies",
    description:
      "Organisations with their associated contacts and deals, plus guarded deletion.",
    icon: Building2,
    testId: "landing-section-companies",
  },
  {
    href: "/deals",
    label: "Deals",
    description:
      "A five-stage pipeline with inline stage changes, value validation, and contact/company consistency.",
    icon: Briefcase,
    testId: "landing-section-deals",
  },
  {
    href: "/activities",
    label: "Activities",
    description:
      "Calls, emails, meetings, and notes you can complete, filter, and tie back to contacts and deals.",
    icon: CheckSquare,
    testId: "landing-section-activities",
  },
];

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
            <span className="inline-flex items-center gap-1.5 rounded-full border border-zinc-200 bg-zinc-50 px-2.5 py-1 text-[11px] font-medium text-zinc-600">
              <Sparkles className="h-3.5 w-3.5" />
              Next.js · TypeScript · Tailwind · Bombadil
            </span>
            <h1 className="mt-4 text-3xl font-semibold tracking-tight text-zinc-900 sm:text-4xl">
              A tiny CRM you can click through — and try to break.
            </h1>
            <p className="mt-4 text-sm leading-6 text-zinc-600 sm:text-base">
              MiniCRM is a beginner-friendly CRM demo for contacts, companies,
              deals, and activities. It also doubles as a realistic target for{" "}
              <span className="font-medium text-zinc-900">
                Antithesis Bombadil
              </span>
              , a property-based browser tester that hammers the app with random
              clicks, typing, resizes, reloads, and keyboard shortcuts while
              checking the rules that must always hold.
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

        {/* Sections */}
        <section aria-labelledby="inside-heading">
          <div className="flex items-end justify-between gap-4">
            <div>
              <h2
                id="inside-heading"
                className="text-lg font-semibold tracking-tight text-zinc-900"
              >
                What&apos;s inside
              </h2>
              <p className="mt-1 text-sm text-zinc-500">
                Five connected sections, seeded with realistic demo data.
              </p>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {crmSections.map((section) => {
              const Icon = section.icon;
              return (
                <Link
                  key={section.href}
                  href={section.href}
                  data-testid={section.testId}
                  className="group flex min-w-0 flex-col rounded-xl border border-zinc-200 bg-white p-5 transition hover:border-zinc-300 hover:shadow-sm"
                >
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-zinc-100 text-zinc-700 transition group-hover:bg-zinc-900 group-hover:text-white">
                      <Icon className="h-4 w-4" />
                    </span>
                    <span className="text-sm font-semibold text-zinc-900">
                      {section.label}
                    </span>
                    <ArrowRight className="ml-auto h-4 w-4 shrink-0 text-zinc-300 transition group-hover:translate-x-0.5 group-hover:text-zinc-600" />
                  </div>
                  <p className="mt-3 text-xs leading-5 text-zinc-600">
                    {section.description}
                  </p>
                </Link>
              );
            })}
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

        {/* Bombadil callout */}
        <section
          aria-labelledby="break-heading"
          className="rounded-2xl border border-amber-200 bg-amber-50 p-6 sm:p-8"
        >
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0 max-w-xl">
              <div className="flex items-center gap-2 text-amber-900">
                <MousePointerClick className="h-4 w-4" />
                <h2
                  id="break-heading"
                  className="text-sm font-semibold tracking-tight"
                >
                  Want to see testing that finds real bugs?
                </h2>
              </div>
              <p className="mt-2 text-xs leading-5 text-amber-900/80">
                Flip a Bug Lab switch, or append{" "}
                <code className="rounded bg-amber-100 px-1 py-0.5 font-mono text-[11px] text-amber-900">
                  ?bug=allowNegativeDealValue
                </code>{" "}
                to a URL, then run Bombadil. It explores the app on its own and
                stops the moment a business rule breaks.
              </p>
            </div>
            <Link
              href="/bombadil"
              data-testid="landing-break-it"
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg bg-amber-900 px-4 py-2.5 text-sm font-medium text-amber-50 transition hover:bg-amber-800"
            >
              Open the Bug Lab
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </section>

        <footer className="border-t border-zinc-200 pt-5 text-xs text-zinc-500">
          Built with the Next.js App Router, TypeScript, and Tailwind CSS. Start
          with the{" "}
          <Link
            href="/dashboard"
            className="font-medium text-zinc-700 underline-offset-2 hover:underline"
          >
            Dashboard
          </Link>{" "}
          or read the walkthrough in the{" "}
          <Link
            href="/bombadil"
            className="font-medium text-zinc-700 underline-offset-2 hover:underline"
          >
            Bombadil Lab
          </Link>
          .
        </footer>
      </div>
    </main>
    </div>
  );
}
