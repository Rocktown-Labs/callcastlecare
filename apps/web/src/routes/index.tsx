import { createFileRoute, getRouteApi } from "@tanstack/react-router";
import { z } from "zod";

import EarnCtaSection from "@/components/home/earn-cta";
import HeroSection from "@/components/home/hero";
import MarketingLayout from "@/components/home/marketing-layout";
import ServicesSection from "@/components/home/services";
import { getVisitorRegion } from "@/functions/get-visitor-region";
import { defaultServiceRegion } from "@/lib/service-regions";

const siteUrl = "https://callcastlecare.com";
const homeTitle = "CastleCare | Fast & Affordable Home Services, On Demand";
const homeDescription =
  "Book fast, affordable lawn care, same-day wash and fold laundry pickup, and window washing with CastleCare across Arkansas.";
const homeImage = `${siteUrl}/callcastlecare/media/home-og.png`;

// `?state=TX` previews another state's service-area section.
const homeSearchSchema = z.object({
  state: z.coerce.string().trim().max(2).optional(),
});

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
  head: () => ({
    links: [{ href: siteUrl, rel: "canonical" }],
    meta: [
      { title: homeTitle },
      { content: homeDescription, name: "description" },
      { content: homeTitle, property: "og:title" },
      { content: homeDescription, property: "og:description" },
      { content: homeImage, property: "og:image" },
      { content: siteUrl, property: "og:url" },
      { content: "website", property: "og:type" },
      { content: "summary_large_image", name: "twitter:card" },
      { content: homeTitle, name: "twitter:title" },
      { content: homeDescription, name: "twitter:description" },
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
              areaServed: {
                "@type": "AdministrativeArea",
                name: "Arkansas",
              },
              image: homeImage,
              logo: `${siteUrl}/callcastlecare/brand/logo-square-512.png`,
              name: "CastleCare",
              url: siteUrl,
            },
            {
              "@id": `${siteUrl}/#website`,
              "@type": "WebSite",
              description: homeDescription,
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
              ].map((name) => ({
                "@type": "Offer",
                itemOffered: {
                  "@type": "Service",
                  areaServed: "Arkansas",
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
  }),
});
