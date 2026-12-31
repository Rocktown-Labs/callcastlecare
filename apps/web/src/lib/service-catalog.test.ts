import { describe, expect, it } from "vitest";

import {
  getPriceUnitSuffix,
  getService,
  getStartingPriceLabel,
  servicePageContent,
} from "./service-catalog";

const getLaundry = () => {
  const laundry = getService("laundry");

  if (!laundry) {
    throw new Error("Laundry service is missing from the catalog.");
  }

  return laundry;
};

const getLaundryCopy = () => {
  const laundry = getLaundry();

  return JSON.stringify(
    {
      cardPriceDetail: laundry.cardPriceDetail,
      cardPriceLabel: laundry.cardPriceLabel,
      description: laundry.description,
      features: laundry.features,
      included: laundry.included,
      page: servicePageContent.laundry,
      seoDescription: laundry.seoDescription,
      subscriptionInfo: laundry.subscriptionInfo,
    },
    null,
    2
  );
};

describe("laundry pricing copy", () => {
  it("uses $75 per order as the Royal Wash starting price", () => {
    const laundry = getLaundry();

    expect(laundry.startingPrice).toBe(75);
    expect(laundry.priceUnit).toBe("order");
    expect(getPriceUnitSuffix(laundry)).toBe(" per order");
    expect(getStartingPriceLabel(laundry)).toBe("$75 per order");
    expect(laundry.cardPriceLabel).toBe("$75 per order");
    expect(laundry.description).toContain("$75 per order");
    expect(laundry.seoDescription).toContain("$75 per order");
  });

  it("uses $75 per order across service page copy, pricing, FAQ, and meta copy", () => {
    const page = servicePageContent.laundry;

    expect(page.aiAnswer).toContain("$75 per order");
    expect(page.intro).toContain("$75 per order");
    expect(page.localProof).toContain("Royal Wash $75 per order");
    expect(page.pricingTiers?.map((tier) => tier.price)).toEqual([
      "$75 per order",
      "$125 per order",
      "$399/mo",
    ]);
    expect(page.pricingTiers?.[0]?.priceValue).toBe(75);
    expect(
      page.faq.find(
        (faq) => faq.question === "How much does laundry pickup cost?"
      )?.answer
    ).toContain("$75 per order");
    expect(page.quoteDetails).toContain(
      "Royal Wash $75 per order for one-time wash and fold"
    );
  });

  it("contains no stale $40 or /load laundry copy", () => {
    const copy = getLaundryCopy();

    expect(copy).not.toMatch(/\$40(?!\d)/u);
    expect(copy).not.toMatch(/\/load\b|per load\b/iu);
  });

  it("contains no em dashes in laundry copy", () => {
    expect(getLaundryCopy()).not.toContain("\u2014");
  });
});
