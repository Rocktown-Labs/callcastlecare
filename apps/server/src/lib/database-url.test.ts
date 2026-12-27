import { env, setRuntimeEnvSource } from "@callcastlecare/env/server";
import { afterEach, describe, expect, it } from "vitest";

import { hasDatabaseRuntimeBinding, resolveDatabaseUrl } from "./database-url";

afterEach(() => {
  setRuntimeEnvSource(process.env);
});

describe("validated Worker environment", () => {
  it("accepts Hyperdrive without a DATABASE_URL binding", () => {
    setRuntimeEnvSource({
      ADMIN_EMAIL: "cg@rocktownlabs.com",
      BETTER_AUTH_SECRET: "test-secret-that-is-at-least-32-characters",
      BETTER_AUTH_URL: "http://localhost:3000",
      CORS_ORIGIN: "http://localhost:3001",
      HYPERDRIVE: { connectionString: "postgres://hyperdrive" },
      NODE_ENV: "test",
    });

    expect(env.ADMIN_EMAIL).toBe("cg@rocktownlabs.com");
    expect(env.DATABASE_URL).toBeUndefined();
  });
});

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
