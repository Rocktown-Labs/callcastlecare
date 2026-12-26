import { createFileRoute } from "@tanstack/react-router";

import EarnCtaSection from "@/components/home/earn-cta";
import HeroSection from "@/components/home/hero";
import MarketingLayout from "@/components/home/marketing-layout";
import PropertiesSection from "@/components/home/properties";
import ServicesSection from "@/components/home/services";
import { getBusinessContactJsonLd } from "@/lib/business-contact";

const siteUrl = "https://callcastlecare.com";
const homeTitle = "CastleCare | Fast & Affordable Home Services, On Demand";
const homeDescription =
  "Book fast, affordable lawn care, laundry pickup, window washing, and pressure washing with CastleCare across Arkansas.";
const homeImage = `${siteUrl}/callcastlecare/media/home-og.png`;

const HomeComponent = () => (
  <MarketingLayout>
    <HeroSection />
    <ServicesSection />
    <EarnCtaSection />
    <PropertiesSection />
  </MarketingLayout>
);

export const Route = createFileRoute("/")({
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
              ...getBusinessContactJsonLd(siteUrl),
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
                "Laundry pickup and wash and fold",
                "Window Washing",
                "Pressure Washing",
                "Pressure washing member seasonal plan",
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
