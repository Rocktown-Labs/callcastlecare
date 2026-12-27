import { describe, expect, it } from "vitest";

import { hasDatabaseRuntimeBinding, resolveDatabaseUrl } from "./database-url";

describe("resolveDatabaseUrl", () => {
  it("prefers the Hyperdrive connection string", () => {
    expect(
      resolveDatabaseUrl({
        DATABASE_URL: "postgres://legacy",
        HYPERDRIVE: { connectionString: "postgres://hyperdrive" },
      })
    ).toBe("postgres://hyperdrive");
  });

  it("keeps direct database URLs as a fallback", () => {
    expect(resolveDatabaseUrl({ DATABASE_URL: "postgres://legacy" })).toBe(
      "postgres://legacy"
    );
  });

  it("returns undefined when neither database source is configured", () => {
    expect(resolveDatabaseUrl({})).toBeUndefined();
  });
});

describe("hasDatabaseRuntimeBinding", () => {
  it("recognizes a Hyperdrive binding without a DATABASE_URL", () => {
    expect(
      hasDatabaseRuntimeBinding({
        HYPERDRIVE: { connectionString: "postgres://hyperdrive" },
      })
    ).toBe(true);
  });

  it("recognizes the direct database URL fallback", () => {
    expect(
      hasDatabaseRuntimeBinding({ DATABASE_URL: "postgres://legacy" })
    ).toBe(true);
  });
});
