import { createFileRoute } from "@tanstack/react-router";

import { InfoPage } from "@/components/marketing/info-page";

const siteUrl = "https://callcastlecare.com";
const pageUrl = `${siteUrl}/terms`;
const pageTitle = "Terms of Service | CastleCare";
const pageDescription =
  "CastleCare terms covering home service bookings, deposits, payments, Right to Fix First guarantees, provider agreements, cancellations, and acceptable platform use.";

const sections = [
  {
    body: "CastleCare helps customers request and book home services including lawn care, laundry pickup, window washing, and pressure washing. Work is performed by CastleCare directly or by background-verified CastleCare Pro providers as part of our certified service network.",
    title: "1. The CastleCare platform",
  },
  {
    body: "Customers agree to provide accurate contact, address, access, service, and property information. You are responsible for making the property reasonably accessible, securing pets, and maintaining safe working conditions during the scheduled 2-hour service window. For pressure washing, confirm that cars are moved, windows and doors are closed, pets are inside, gates are unlocked, and a working outdoor spigot is available.",
    title: "2. Customer responsibilities & property access",
  },
  {
    body: "Quotes and starting prices are calculated based on user-submitted details such as grass height, window stories, bedding inclusions, and pressure washing scope, square footage, surface, and add-ons. Final charges may be adjusted if actual property conditions, window counts, or scope differ materially from initial disclosures. Pressure washing prices are recomputed from the scope you submit, and custom jobs are confirmed from your photos before the final balance is invoiced.",
    title: "3. Quotes, scope & transparent pricing",
  },
  {
    body: "Pressure washing serves driveways made of concrete, asphalt, or pavers, plus walkways, porches, and low-pressure house soft wash on siding, trim, soffits, fascia, and foundation. We do not clean loose-stone driveways or roofs. Every pressure washing booking requires at least one intake photo of the areas to be washed so we can confirm size, surface, and staining before the final invoice.",
    title: "4. Pressure washing surfaces, photos & access",
  },
  {
    body: "Pressure washing bookings may include a provisional $50 heavy stain treatment. We confirm staining from your photos and remove the provisional fee before the final invoice if photos show light staining. Oil, rust, and red clay stains often lighten, but some may not fully disappear, and CastleCare does not promise complete stain removal.",
    title: "5. Provisional heavy stain treatment",
  },
  {
    body: "Larger one-time services reserve the 2-hour arrival window with a $75 deposit or Pay in full today. Small $75 entry services and laundry-only orders are paid in full today. Laundry-only orders are paid at checkout before pickup. Remaining balances are invoiced after completion according to the checkout option selected, and deposits are applied to the final balance.",
    title: "6. Deposits, billing & payment authorization",
  },
  {
    body: "CastleCare stands behind the quality of every completed service. If a customer is unsatisfied with a lawn cut, window washing, laundry order, or pressure washing visit, CastleCare reserves the Right to Fix First: our team or provider will perform a complimentary re-service within 48 hours to correct any specific quality defects prior to issuing any partial or full refund, provided no intentional property damage occurred.",
    title: "7. Quality satisfaction & Right to Fix First",
  },
  {
    body: "Booking cancellations made at least 12 hours prior to the scheduled window receive a full deposit refund or credit. Same-day cancellations, inaccessible properties, or no-shows after provider arrival may forfeit the deposit or incur a $25 dispatch fee.",
    title: "8. Cancellations & rescheduling policy",
  },
  {
    body: "CastleCare Pro providers operate as 1099 independent contractors, not W-2 employees. The independent contractor relationship is separate from any employment relationship, and providers control how they perform accepted jobs subject to platform quality and safety standards. Providers must complete background and MVR screening ($50 express setup fee), maintain valid equipment and vehicle insurance, submit required in-app before and after photo proof, and uphold strict customer privacy. Earnings begin at a 60/40 payout split with 70/30 (Gold) and 80/20 (Elite) performance tiers based on completed job ratings. Nothing in these terms creates an employment, joint venture, or W-2 relationship.",
    title: "9. CastleCare Pro provider terms & 1099 agreement",
  },
  {
    body: "Users and providers shall not submit false information, tamper with service tracking, harass platform members, or engage in direct off-platform circumvention. CastleCare reserves the right to suspend accounts for safety, fraud, or quality violations.",
    title: "10. Acceptable use & network integrity",
  },
  {
    body: "CastleCare is not liable for indirect, incidental, or consequential damages to the maximum extent permitted by applicable law. Service liability for verified property damage caused directly by provider negligence is limited to actual direct repair costs.",
    title: "11. Limits of liability",
  },
] as const;

const RouteComponent = () => (
  <InfoPage
    description="These terms describe the practical rules for using CastleCare to book, provide, and manage home services, including our Quality Satisfaction Right to Fix First guarantee and Provider 1099 terms."
    eyebrow="Legal"
    title="Terms of Service"
  >
    <section className="px-4 py-16 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-4xl">
        <div className="rounded-3xl border border-lime-300/60 bg-lime-500/10 p-5 text-sm leading-6 text-slate-800">
          <p className="font-extrabold text-slate-950">
            Guaranteed Quality & Service Protection
          </p>
          <p className="mt-1 text-slate-700">
            Every booking is backed by our{" "}
            <strong>Right to Fix First Guarantee</strong>. If a service is not
            performed to 5-star standards, we send a provider to correct it
            within 48 hours free of charge before any refund processing.
          </p>
        </div>
        <div className="mt-8 grid gap-5">
          {sections.map((section) => (
            <article
              className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm"
              key={section.title}
            >
              <h2 className="text-xl font-black text-slate-950">
                {section.title}
              </h2>
              <p className="mt-3 text-base leading-7 text-slate-600">
                {section.body}
              </p>
            </article>
          ))}
        </div>
      </div>
    </section>
  </InfoPage>
);

export const Route = createFileRoute("/terms")({
  component: RouteComponent,
  head: () => ({
    links: [{ href: pageUrl, rel: "canonical" }],
    meta: [
      { title: pageTitle },
      { content: pageDescription, name: "description" },
      { content: pageTitle, property: "og:title" },
      { content: pageDescription, property: "og:description" },
      { content: pageUrl, property: "og:url" },
    ],
  }),
});
