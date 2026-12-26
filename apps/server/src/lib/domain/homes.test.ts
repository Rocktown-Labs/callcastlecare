import {
  homeConfigurationSchema,
  getHomePriceCents,
} from "@callcastlecare/api/homes";
import { describe, expect, it } from "vitest";

import { checkoutPreviewItemSchema } from "../../routes/schemas";
import { computeCheckoutPreview } from "./checkout";

const configuration = {
  color: "blue",
  emptyContainer: true,
  model: "residential",
} as const;

describe("Homes preorder", () => {
  it("saves the complete configuration while charging only the fixed deposit", () => {
    const result = computeCheckoutPreview({
      address: "123 Main St",
      items: [{ homeConfiguration: configuration, itemKind: "home_preorder" }],
      travelFeeCents: 10_000,
    });
    expect(getHomePriceCents(configuration)).toBe(4_870_000);
    expect(result.totalCents).toBe(500_000);
    expect(result.travelFeeCents).toBe(0);
    expect(result.depositCents).toBe(500_000);
    expect(result.requiresFullPayment).toBe(true);
    expect(result.lineItems).toHaveLength(1);
    expect(result.lineItems[0]?.metadata.homeConfiguration).toEqual(
      configuration
    );
    expect(result.lineItems[0]?.metadata.homeTotalPriceCents).toBe(4_870_000);
    // The quote id is assigned by the server when the checkout is reserved.
    expect(result.lineItems[0]?.metadata.homeQuoteId).toBeNull();
  });
  it("rejects forged options and a missing configuration", () => {
    expect(
      homeConfigurationSchema.safeParse({ ...configuration, model: "free" })
        .success
    ).toBe(false);
    expect(
      checkoutPreviewItemSchema.safeParse({ itemKind: "home_preorder" }).success
    ).toBe(false);
    expect(
      checkoutPreviewItemSchema.safeParse({
        homeConfiguration: configuration,
        itemKind: "home_preorder",
        planId: "groundskeeper-one-time",
      }).success
    ).toBe(false);
  });
});
