import { createFileRoute, getRouteApi } from "@tanstack/react-router";

import EarnCtaSection from "@/components/home/earn-cta";
import HeroSection from "@/components/home/hero";
import MarketingLayout from "@/components/home/marketing-layout";
import ServicesSection from "@/components/home/services";
import { getVisitorRegion } from "@/functions/get-visitor-region";
import { getBusinessContactJsonLd } from "@/lib/business-contact";
import { homeSearchSchema } from "@/lib/home-search";
import { defaultServiceRegion } from "@/lib/service-regions";
import type { ServiceRegion } from "@/lib/service-regions";

const siteUrl = "https://callcastlecare.com";
const launchStateName = defaultServiceRegion.stateName;
const homeTitle = "CastleCare | Fast & Affordable Home Services, On Demand";
const homeDescription = `Book fast, affordable lawn care, same-day wash and fold laundry pickup, window washing, and pressure washing with CastleCare across ${launchStateName}.`;
const homeImage = `${siteUrl}/callcastlecare/media/home-og.png`;

const getHomeSeo = (region?: ServiceRegion) => {
  const activeRegion = region ?? defaultServiceRegion;
  const isLive = activeRegion.status === "live";
  const title = isLive
    ? homeTitle
    : `CastleCare | Home Services for ${activeRegion.stateName} Households`;
  const description = isLive
    ? homeDescription
    : `Book fast, affordable lawn care, same-day wash and fold laundry pickup, window washing, and pressure washing with CastleCare. Live in ${launchStateName} and taking ${activeRegion.stateName} bookings online.`;

  return { activeRegion, description, isLive, title };
};

const homeRoute = getRouteApi("/");

const HomeComponent = () => {
  const region = homeRoute.useLoaderData() ?? defaultServiceRegion;

  return (
    <MarketingLayout>
      <HeroSection />
      <ServicesSection region={region} />
      <EarnCtaSection />
    </MarketingLayout>
  );
};

// validateSearch and loaderDeps must precede loader so `deps` is typed.
// oxlint-disable-next-line sort-keys
export const Route = createFileRoute("/")({
  validateSearch: homeSearchSchema,
  loaderDeps: ({ search }) => ({ state: search.state }),
  loader: async ({ deps }) => {
    try {
      return await getVisitorRegion({ data: { state: deps.state } });
    } catch {
      return defaultServiceRegion;
    }
  },
  component: HomeComponent,
  head: ({ loaderData }) => {
    const { activeRegion, description, isLive, title } = getHomeSeo(loaderData);
    // The launch market leads the organization schema. Other states visitors
    // can book from are listed after it so the structured data agrees with the
    // region-aware page copy.
    const areaServedNames = isLive
      ? [launchStateName]
      : [launchStateName, activeRegion.stateName];
    const organizationAreaServed = areaServedNames.map((name) => ({
      "@type": "AdministrativeArea",
      name,
    }));
    const offerAreaServed = isLive ? launchStateName : areaServedNames;

    return {
      links: [{ href: siteUrl, rel: "canonical" }],
      meta: [
        { title },
        { content: description, name: "description" },
        { content: title, property: "og:title" },
        { content: description, property: "og:description" },
        { content: homeImage, property: "og:image" },
        { content: siteUrl, property: "og:url" },
        { content: "website", property: "og:type" },
        { content: "summary_large_image", name: "twitter:card" },
        { content: title, name: "twitter:title" },
        { content: description, name: "twitter:description" },
        { content: homeImage, name: "twitter:image" },
      ],
      scripts: [
        {
          children: JSON.stringify({
            "@context": "https://schema.org",
            "@graph": [
              {
                "@id": `${siteUrl}/#organization`,
                "@type": "LocalBusiness",
                areaServed:
                  organizationAreaServed.length === 1
                    ? organizationAreaServed[0]
                    : organizationAreaServed,
                image: homeImage,
                logo: `${siteUrl}/callcastlecare/brand/logo-square-512.png`,
                name: "CastleCare",
                url: siteUrl,
                ...getBusinessContactJsonLd(siteUrl),
              },
              {
                "@id": `${siteUrl}/#website`,
                "@type": "WebSite",
                description,
                name: "CastleCare",
                publisher: {
                  "@id": `${siteUrl}/#organization`,
                },
                url: siteUrl,
              },
              {
                "@id": `${siteUrl}/#service-catalog`,
                "@type": "OfferCatalog",
                itemListElement: [
                  "Lawn Care",
                  "Same-day wash and fold laundry pickup",
                  "Window Washing",
                  "Pressure Washing",
                  "Pressure washing member seasonal plan",
                ].map((name) => ({
                  "@type": "Offer",
                  itemOffered: {
                    "@type": "Service",
                    areaServed: offerAreaServed,
                    name,
                  },
                })),
                name: "CastleCare home services",
              },
            ],
          }),
          type: "application/ld+json",
        },
      ],
    };
  },
});
