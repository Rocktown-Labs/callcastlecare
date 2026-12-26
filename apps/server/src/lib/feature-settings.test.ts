import { beforeEach, describe, expect, it, vi } from "vitest";

import { getFeatureSettings } from "./feature-settings";

const mocks = vi.hoisted(() => ({ limit: vi.fn() }));

vi.mock("@callcastlecare/db", () => ({
  db: {
    select: vi.fn(() => ({
      from: vi.fn(() => ({ limit: mocks.limit })),
    })),
  },
}));

vi.mock("@callcastlecare/db/schema/index", () => ({
  checkoutSettings: { homesEnabled: "homes_enabled" },
}));

describe("getFeatureSettings", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("keeps Homes off when no settings row exists", async () => {
    mocks.limit.mockResolvedValue([]);
    await expect(getFeatureSettings()).resolves.toEqual({
      homesEnabled: false,
    });
  });

  it("keeps Homes off when the column is missing or the database fails", async () => {
    mocks.limit.mockRejectedValue(
      new Error('column "homes_enabled" does not exist')
    );
    await expect(getFeatureSettings()).resolves.toEqual({
      homesEnabled: false,
    });
  });

  it("turns Homes on only when an administrator enabled it", async () => {
    mocks.limit.mockResolvedValue([{ homesEnabled: true }]);
    await expect(getFeatureSettings()).resolves.toEqual({
      homesEnabled: true,
    });
  });
});
