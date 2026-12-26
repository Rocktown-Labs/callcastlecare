import { createFileRoute } from "@tanstack/react-router";

import { InfoPage } from "@/components/marketing/info-page";

const siteUrl = "https://callcastlecare.com";
const pageUrl = `${siteUrl}/faq`;
const pageTitle = "CastleCare FAQ | Booking, Deposits, and Home Services";
const pageDescription =
  "Answers about booking CastleCare lawn care, laundry pickup, window washing, service windows, deposits, subscriptions, and provider onboarding.";

const faqs = [
  {
    answer:
      "You choose the services, address, date, and two-hour arrival window. CastleCare then asks the service-specific questions needed for a useful quote and guides you to your deposit or checkout choice.",
    question: "How does CastleCare booking work?",
  },
  {
    answer:
      "Lawn Care, Window Washing, and Pressure Washing reserve larger one-time jobs with a $75 deposit or Pay in full today. Small $75 entry services, including Royal Wash laundry, are paid in full today. Laundry-only orders are always paid up front.",
    question: "How does the $75 deposit work?",
  },
  {
    answer:
      "On larger one-time jobs you can choose Pay in full today or a $75 deposit today with the remaining balance invoiced after completion. Returning customers may also see a deposit now, cash later option. Recurring plans and subscriptions are billed monthly starting today.",
    question: "What are my payment choices?",
  },
  {
    answer:
      "Royal Wash is $75 per order. Royal Wash + Bedding is $125 per order. Royal Wash Supreme is $399/mo for a family of 3 to 4 and includes weekly pickup, wash, fold, and delivery with bedding included. Extra load or bag is +$50 and extra comforter is +$25. Supreme members can pause or skip for a credit, with no rollover and no unlimited loads.",
    question: "How much does laundry pickup cost?",
  },
  {
    answer:
      "Driveway pressure washing starts at $149 for Small, $199 for Standard, and $279 for Large. House soft wash starts at $249, Full Castle Exterior bundles start at $349, and the member seasonal tier is $379. Over 1,000 sq ft driveway or custom home jobs are quoted from photos.",
    question: "How much does pressure washing cost?",
  },
  {
    answer:
      "Pressure washing cleans driveways made of concrete, asphalt, or pavers, plus walkways, porches, and low-pressure house soft wash on siding, trim, soffits, fascia, and foundation. We do not clean loose-stone driveways or roofs. Every pressure washing booking requires at least one photo so we can confirm size, surface, and staining before the final invoice.",
    question: "What does pressure washing include?",
  },
  {
    answer:
      "A provisional $50 heavy stain treatment can be added to a pressure washing booking. We confirm it from your photos and remove the fee before the final invoice if photos show light staining. Oil, rust, and red clay stains often lighten, but some may not fully disappear.",
    question: "What is the provisional stain fee?",
  },
  {
    answer:
      "Public appointment windows are built as two-hour blocks. The current booking flow shows windows from 6am to 8pm so customers can choose a practical time.",
    question: "How long is each appointment window?",
  },
  {
    answer:
      "For lawn care, CastleCare asks about grass height and property fit. For laundry, it asks whether bedding is included. For window washing, it asks stories, pane count, cleaning scope, screens, and optional photos. For pressure washing, it asks you to size the driveway or house, confirm an outdoor spigot, upload at least one photo, and confirm prep.",
    question: "What details do you need for each service?",
  },
  {
    answer:
      "CastleCare currently serves Arkansas, with Central Arkansas as the first operating focus. Pressure washing serves Little Rock, North Little Rock, Conway, Searcy, Cabot, Bryant, Maumelle, and nearby Central Arkansas towns. Service-area requests help prioritize where the network expands next.",
    question: "Where is CastleCare available?",
  },
  {
    answer:
      "Yes. The site supports recurring care plans for qualifying services, including lawn care, laundry, window washing, pressure washing, and combo subscriptions when the selected services qualify. Combo prices start at $179/mo for Monthly CastleCare, $249/mo for Bi-Weekly Royal Duo, $449/mo for Royal Linen & Panes Duo, $339/mo for Crown Estate Trio, and $429/mo for Crown Estate Trio Deluxe.",
    question: "Can I book recurring service?",
  },
  {
    answer:
      "After checkout, customers can use their CastleCare account to keep booking details, service status, deposits, and checkout preferences together.",
    question: "Do I need an account before booking?",
  },
  {
    answer:
      "Provider onboarding starts on the Earn page. CastleCare is building toward an on-demand worker network for lawn care, laundry pickup, window washing, and pressure washing.",
    question: "How do I work with CastleCare?",
  },
  {
    answer:
      "Email help@callcastlecare.com or send a request through the Help Center at /help. If a customer support phone number is available, it appears in the footer and can be tapped to call.",
    question: "How do I contact CastleCare?",
  },
] as const;

const RouteComponent = () => (
  <InfoPage
    description="Straight answers about the current CastleCare booking flow, service details, coverage, deposits, and provider onboarding."
    eyebrow="FAQ"
    title="Questions customers ask before booking"
  >
    <section className="px-4 py-16 sm:px-6 lg:px-8">
      <div className="mx-auto grid max-w-5xl gap-4">
        {faqs.map((faq) => (
          <article
            className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm"
            key={faq.question}
          >
            <h2 className="text-xl font-black tracking-tight">
              {faq.question}
            </h2>
            <p className="mt-3 text-base leading-7 text-slate-600">
              {faq.answer}
            </p>
          </article>
        ))}
      </div>
    </section>
  </InfoPage>
);

export const Route = createFileRoute("/faq")({
  component: RouteComponent,
  head: () => ({
    links: [{ href: pageUrl, rel: "canonical" }],
    meta: [
      { title: pageTitle },
      { content: pageDescription, name: "description" },
      { content: pageTitle, property: "og:title" },
      { content: pageDescription, property: "og:description" },
      { content: pageUrl, property: "og:url" },
      { content: "website", property: "og:type" },
    ],
    scripts: [
      {
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: faqs.map((faq) => ({
            "@type": "Question",
            acceptedAnswer: {
              "@type": "Answer",
              text: faq.answer,
            },
            name: faq.question,
          })),
        }),
        type: "application/ld+json",
      },
    ],
  }),
});
