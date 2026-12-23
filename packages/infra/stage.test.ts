import { describe, expect, it } from "vitest";

import {
  API_ORIGIN,
  WEB_ORIGIN,
  getCorsOrigins,
  getHyperdriveId,
  getPreviewApiOrigin,
  getPreviewName,
  getPreviewWebOrigin,
  getStripeWebhookOrigin,
  isPreviewStage,
  isProductionStage,
} from "./stage";

describe("infra stage helpers", () => {
  it("recognizes pr-<number> preview stages and protects production stages", () => {
    expect(isPreviewStage("pr-42")).toBe(true);
    expect(isPreviewStage("live_ubuntu")).toBe(false);
    expect(isPreviewStage("production")).toBe(false);
    expect(isPreviewStage("pr-preview")).toBe(false);

    expect(isProductionStage("live_ubuntu")).toBe(true);
    expect(isProductionStage("production")).toBe(true);
    expect(isProductionStage("pr-42")).toBe(false);
  });

  it("builds preview web and api origins on callcastlecare.com", () => {
    expect(getPreviewName("pr-42")).toBe("pr-42");
    expect(getPreviewWebOrigin("pr-42")).toBe(
      "https://pr-42.callcastlecare.com"
    );
    expect(getPreviewApiOrigin("pr-42")).toBe(
      "https://pr-42.api.callcastlecare.com"
    );
  });

  it("derives CORS_ORIGIN and Stripe webhook URLs per stage", () => {
    expect(getCorsOrigins("pr-42")).toBe("https://pr-42.callcastlecare.com");
    expect(getCorsOrigins("live_ubuntu")).toBe(WEB_ORIGIN);
    expect(getCorsOrigins("pr-42", "https://custom.example.com")).toBe(
      "https://custom.example.com"
    );

    expect(getStripeWebhookOrigin("pr-42")).toBe(
      "https://pr-42.api.callcastlecare.com"
    );
    expect(getStripeWebhookOrigin("live_ubuntu")).toBe(API_ORIGIN);
  });

  it("resolves Hyperdrive IDs per stage", () => {
    expect(
      getHyperdriveId("pr-51", {
        HYPERDRIVE_ID: "prod-id",
        PREVIEW_HYPERDRIVE_ID: "preview-id",
      })
    ).toBe("preview-id");

    expect(
      getHyperdriveId("pr-51", {
        HYPERDRIVE_ID: "fallback-id",
        PREVIEW_HYPERDRIVE_ID: "   ",
      })
    ).toBe("fallback-id");

    expect(
      getHyperdriveId("live_ubuntu", {
        PREVIEW_HYPERDRIVE_ID: "preview-id",
      })
    ).toBeUndefined();

    expect(
      getHyperdriveId("live_ubuntu", {
        HYPERDRIVE_ID: "prod-id",
        PREVIEW_HYPERDRIVE_ID: "preview-id",
      })
    ).toBe("prod-id");
  });
});
