import { createFileRoute } from "@tanstack/react-router";

import EarnBenefits from "@/components/earn/earn-benefits";
import EarnCoverage from "@/components/earn/earn-coverage";
import EarnHero from "@/components/earn/earn-hero";
import EarnHowItWorks from "@/components/earn/earn-how-it-works";
import EarnOnboarding from "@/components/earn/earn-onboarding";
import EarnServices from "@/components/earn/earn-services";
import EarnTiers from "@/components/earn/earn-tiers";
import EarnWorkflowSpecs from "@/components/earn/earn-workflow-specs";
import MarketingLayout from "@/components/home/marketing-layout";

const siteUrl = "https://callcastlecare.com";
const earnUrl = `${siteUrl}/earn`;
const earnTitle = "Earn with CastleCare | Home Service Jobs Across Arkansas";
const earnDescription =
  "Apply to provide lawn care, laundry, window washing, or pressure washing across Arkansas as an Independent Pro Partner, or join the free CastleCare Field Crew waitlist.";
const earnImage = `${siteUrl}/callcastlecare/media/earn-og.png`;

const EarnRoute = () => (
  <MarketingLayout>
    <EarnHero />
    <EarnHowItWorks />
    <EarnBenefits />
    <EarnServices />
    <EarnCoverage />
    <EarnOnboarding />
    <EarnTiers />
    <EarnWorkflowSpecs />
  </MarketingLayout>
);

export const Route = createFileRoute("/earn")({
  component: EarnRoute,
  head: () => ({
    links: [{ href: earnUrl, rel: "canonical" }],
    meta: [
      { title: earnTitle },
      { content: earnDescription, name: "description" },
      { content: earnTitle, property: "og:title" },
      { content: earnDescription, property: "og:description" },
      { content: earnImage, property: "og:image" },
      { content: earnUrl, property: "og:url" },
      { content: "website", property: "og:type" },
      { content: "summary_large_image", name: "twitter:card" },
      { content: earnTitle, name: "twitter:title" },
      { content: earnDescription, name: "twitter:description" },
      { content: earnImage, name: "twitter:image" },
    ],
    scripts: [
      {
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@graph": [
            {
              "@id": `${siteUrl}/#organization`,
              "@type": "Organization",
              logo: `${siteUrl}/callcastlecare/brand/logo-square-512.png`,
              name: "CastleCare",
              url: siteUrl,
            },
            {
              "@id": `${earnUrl}#webpage`,
              "@type": "WebPage",
              about: [
                "lawn care provider opportunities",
                "laundry pickup and wash and fold provider opportunities",
                "window washing provider opportunities",
                "pressure washing provider opportunities",
                "on-demand home service jobs in Arkansas",
              ],
              description: earnDescription,
              image: earnImage,
              isPartOf: {
                "@id": `${siteUrl}/#organization`,
              },
              name: earnTitle,
              url: earnUrl,
            },
            {
              "@id": `${earnUrl}#application`,
              "@type": "ApplyAction",
              name: "Apply to earn with CastleCare",
              target: `${earnUrl}#apply`,
            },
          ],
        }),
        type: "application/ld+json",
      },
    ],
  }),
});
