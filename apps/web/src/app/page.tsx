import Link from "next/link";
import type { Metadata } from "next";
import { buttonVariants } from "@/shared/components/ui/button";
import {
  APP_NAME,
  APP_SERVICES,
  APP_TAGLINE_ENGLISH,
} from "@/shared/constants/appMetadata";
import { cn } from "@/shared/lib/utils";

const PAGE_TITLE = `${APP_NAME} — Budget, property and rental management`;

export const metadata: Metadata = {
  title: { absolute: PAGE_TITLE },
  description:
    "Two tools in one app: a monthly budget and expense tracker for your own money, and rental management for houses, apartments, rooms and condos, with tenants, rent, repairs and a dashboard.",
  alternates: { canonical: "/" },
  openGraph: {
    title: PAGE_TITLE,
    description:
      "Track your monthly budget and expenses, and manage any rental property: tenants, rent, repairs and income in one place.",
    type: "website",
    url: "/",
  },
  twitter: { card: "summary_large_image" },
};

// The two halves of the app. Either works on its own.
const pillars = [
  {
    label: "Personal budget",
    title: "Know where your money goes",
    text: "Set a budget for the month, log what you spend by category, and see what is left before payday.",
    points: [
      "A monthly budget with what's left to spend",
      "Expenses by category, in your currency",
      "Month by month history",
    ],
    href: "/tracker",
    cta: "Track my budget",
  },
  {
    label: "Rental management",
    title: "Run any rental property",
    text: "Houses, apartments, boarding rooms or condo units: long-term tenants or short stays, all in one place.",
    points: [
      "Properties, units, tenants and leases or stays",
      "Rent due, paid and late, with reminders",
      "Repair requests, costs and your repair contacts",
      "A dashboard with income, occupancy and expenses",
    ],
    href: "/dashboard",
    cta: "Manage my rentals",
  },
];

const habits = [
  "Set a budget at the start of every month",
  "Log each expense the day you spend it",
  "Record rent the day it arrives",
  "Log each repair and what it cost",
  "Check the dashboard before the month ends",
];

const LandingPage = () => {
  return (
    <main className="relative w-full flex-1 overflow-hidden">
      <div aria-hidden className="pointer-events-none absolute inset-0">
        <div className="absolute inset-x-0 top-0 h-[520px] bg-brand bg-capiz opacity-[0.06]" />
        <div className="absolute -top-48 left-1/4 size-[620px] rounded-full bg-mango/25 blur-3xl" />
        <div className="absolute top-1/3 -right-40 size-[520px] rounded-full bg-brand/15 blur-3xl" />
      </div>

      <div className="relative z-10 mx-auto flex max-w-4xl flex-col gap-16 px-6 py-12 sm:py-16">
        <header className="text-center">
          <p className="text-[11px] font-semibold tracking-[0.28em] text-brand-foreground uppercase">
            {APP_SERVICES}
          </p>
          {/* APP_TAGLINE, with the last line in the brand color. */}
          <h1 className="mx-auto mt-5 max-w-2xl font-display text-4xl leading-[1.08] font-medium tracking-tight sm:text-6xl">
            Kwarta Mo, Condo Mo, Apartment Mo,{" "}
            <em className="text-brand">Kontrolado Mo.</em>
          </h1>
          <p className="mt-5 font-display text-xl text-brand-foreground">
            {APP_TAGLINE_ENGLISH}
          </p>
          <p className="mx-auto mt-4 max-w-xl text-lg leading-relaxed text-muted-foreground">
            {APP_NAME} is two tools in one app: a personal budget tracker for
            your own spending, and rental management for any property you rent
            out. Use one, or both.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link
              href="/tracker"
              className={cn(
                buttonVariants(),
                "h-auto rounded-full px-8 py-4 shadow-lg shadow-brand/25",
              )}
            >
              Track my budget
            </Link>
            <Link
              href="/dashboard"
              className={cn(
                buttonVariants({ variant: "outline" }),
                "h-auto rounded-full px-8 py-4",
              )}
            >
              Manage my rentals
            </Link>
          </div>
        </header>

        <section aria-labelledby="pillars">
          <h2
            id="pillars"
            className="text-center font-display text-3xl font-medium tracking-tight sm:text-4xl"
          >
            What {APP_NAME} does
          </h2>
          <div className="mt-10 grid grid-cols-1 gap-5 md:grid-cols-2">
            {pillars.map((pillar) => (
              <article
                key={pillar.label}
                className="flex flex-col rounded-2xl border bg-card/80 p-6 shadow-[0_18px_40px_-24px_rgb(29_43_46/0.35)]"
              >
                <p className="text-[11px] font-semibold tracking-[0.2em] text-brand uppercase">
                  {pillar.label}
                </p>
                <h3 className="mt-3 font-display text-2xl font-medium">
                  {pillar.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  {pillar.text}
                </p>
                <ul className="mt-4 flex flex-1 flex-col gap-2 text-sm">
                  {pillar.points.map((point) => (
                    <li key={point} className="flex items-start gap-3">
                      <span className="mt-1.5 size-2 shrink-0 rounded-full bg-brand" />
                      {point}
                    </li>
                  ))}
                </ul>
                <Link
                  href={pillar.href}
                  className={cn(
                    buttonVariants({ variant: "outline" }),
                    "mt-6 h-10 self-start rounded-full px-5",
                  )}
                >
                  {pillar.cta}
                </Link>
              </article>
            ))}
          </div>
        </section>

        <section
          aria-labelledby="habits"
          className="rounded-2xl border bg-gradient-to-r from-mango/30 via-mango/15 to-brand/10 p-8"
        >
          <h2
            id="habits"
            className="font-display text-2xl font-medium tracking-tight sm:text-3xl"
          >
            Five habits for calmer money
          </h2>
          <ul className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
            {habits.map((habit) => (
              <li key={habit} className="flex items-start gap-3 text-sm">
                <span className="mt-1.5 size-2 shrink-0 rounded-full bg-brand" />
                {habit}
              </li>
            ))}
          </ul>
        </section>

        <section className="text-center">
          <h2 className="font-display text-3xl font-medium tracking-tight sm:text-4xl">
            Start with what you need today.
          </h2>
          <p className="mx-auto mt-4 max-w-md text-muted-foreground">
            Set this month&apos;s budget, or add your first property. You can
            add the other one any time.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link
              href="/tracker"
              className={cn(buttonVariants(), "h-auto rounded-full px-8 py-4")}
            >
              Set my budget
            </Link>
            <Link
              href="/properties"
              className={cn(
                buttonVariants({ variant: "outline" }),
                "h-auto rounded-full px-8 py-4",
              )}
            >
              Add a property
            </Link>
          </div>
        </section>

        <footer className="flex items-center justify-between border-t pt-6 text-[11px] tracking-[0.2em] text-muted-foreground uppercase">
          <span>{APP_NAME}</span>
          <Link href="/privacy" className="hover:text-foreground">
            Privacy
          </Link>
          <span>Iloilo City</span>
        </footer>
      </div>
    </main>
  );
};

export default LandingPage;
