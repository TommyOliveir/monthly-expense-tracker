import Link from "next/link";
import type { Metadata } from "next";
import { buttonVariants } from "@/shared/components/ui/button";
import { cn } from "@/shared/lib/utils";

export const metadata: Metadata = {
  title: "IPON Ledger — Rentals and money for your Iloilo condo",
  description:
    "Keep your condo units, tenants, rent and repairs in one place. IPON Ledger is a simple rental ledger for property owners in Iloilo, with a personal expense tracker built in.",
  alternates: { canonical: "/" },
  openGraph: {
    title: "IPON Ledger — Rentals and money for your Iloilo condo",
    description:
      "Units, tenants, rent and repairs in one place, plus a personal expense tracker. Made for owners in Iloilo.",
    type: "website",
    url: "/",
  },
  twitter: { card: "summary_large_image" },
};

const services = [
  {
    number: "01",
    title: "Every unit in one list",
    text: "Your condos in Mandurriao, Jaro or Molo: unit numbers, rent, photos and papers, and which ones are occupied or vacant.",
  },
  {
    number: "02",
    title: "Tenants and stays",
    text: "Long-term leases with a monthly due date, or short stays by the night. Contacts and agreements are kept with each tenant.",
  },
  {
    number: "03",
    title: "Rent you can see",
    text: "Paid, partial or overdue at a glance, whether they paid by cash, GCash, Maya or bank transfer.",
  },
];

const habits = [
  "Record rent the day it arrives",
  "Keep a photo of every unit before move-in",
  "Store the signed lease with the tenant",
  "Log each repair and what it cost",
  "Track your own spending next to your rentals",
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
            Made in Iloilo, for Iloilo owners
          </p>
          <h1 className="mx-auto mt-5 max-w-2xl font-display text-5xl leading-[1.08] font-medium tracking-tight sm:text-6xl">
            Your condo rentals,
            <br />
            <em className="text-brand">all in one ledger.</em>
          </h1>
          <p className="mx-auto mt-6 max-w-xl text-lg leading-relaxed text-muted-foreground">
            Units, tenants, rent and repairs in one place, plus the expense
            tracker that started it all. Less guessing, more ipon.
          </p>
          <div className="mt-8">
            <Link
              href="/properties"
              className={cn(
                buttonVariants(),
                "h-auto rounded-full px-8 py-4 shadow-lg shadow-brand/25",
              )}
            >
              Open your properties
            </Link>
          </div>
        </header>

        <section aria-labelledby="services">
          <h2
            id="services"
            className="text-center font-display text-3xl font-medium tracking-tight sm:text-4xl"
          >
            What IPON Ledger keeps track of
          </h2>
          <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-3">
            {services.map((service) => (
              <article
                key={service.number}
                className="rounded-2xl border bg-card/80 p-6 shadow-[0_18px_40px_-24px_rgb(29_43_46/0.35)]"
              >
                <div className="font-display text-sm font-semibold text-brand">
                  {service.number}
                </div>
                <h3 className="mt-3 font-display text-xl font-medium">
                  {service.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  {service.text}
                </p>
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
            Five habits of calm landlords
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
            Start with one unit today.
          </h2>
          <p className="mx-auto mt-4 max-w-md text-muted-foreground">
            Add a property, list its units and upload a few photos. The rest
            follows as you use it.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link
              href="/properties"
              className={cn(buttonVariants(), "h-auto rounded-full px-8 py-4")}
            >
              Add a property
            </Link>
            <Link
              href="/tracker"
              className={cn(
                buttonVariants({ variant: "outline" }),
                "h-auto rounded-full px-8 py-4",
              )}
            >
              Track my expenses
            </Link>
          </div>
        </section>

        <footer className="flex items-center justify-between border-t pt-6 text-[11px] tracking-[0.2em] text-muted-foreground uppercase">
          <span>IPON Ledger</span>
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
