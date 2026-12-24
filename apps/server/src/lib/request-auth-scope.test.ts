import type { AuthConfig } from "@callcastlecare/auth";
import type { Database } from "@callcastlecare/db";
import { describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  betterAuth: vi.fn((config: { database?: unknown }) => ({
    database: config.database,
  })),
  drizzleAdapter: vi.fn((database: unknown) => database),
}));

vi.mock("better-auth", () => ({
  betterAuth: mocks.betterAuth,
}));

vi.mock("better-auth/adapters/drizzle", () => ({
  drizzleAdapter: mocks.drizzleAdapter,
}));

vi.mock("better-auth/plugins/admin", () => ({
  admin: vi.fn(() => ({})),
}));

vi.mock("better-auth/plugins/email-otp", () => ({
  emailOTP: vi.fn(() => ({})),
}));

vi.mock("@better-auth/expo", () => ({
  expo: vi.fn(() => ({})),
}));

vi.mock("@better-auth/stripe", () => ({
  stripe: vi.fn(() => ({})),
}));

const { configureAuth, getAuth, withRequestAuth } =
  await import("@callcastlecare/auth");

const config = {
  ADMIN_EMAIL: "admin@callcastlecare.com",
  BETTER_AUTH_SECRET: "test-secret-that-is-at-least-32-characters",
  BETTER_AUTH_URL: "http://localhost:3000",
  CORS_ORIGIN: "http://localhost:3001",
} as AuthConfig;

const getAuthDatabase = () =>
  (getAuth() as unknown as { database: unknown }).database;

const asDatabase = (value: { marker: string }) => value as unknown as Database;

describe("request-scoped auth instance", () => {
  it("keeps concurrent request scopes isolated and discards instances afterward", async () => {
    const firstGate = Promise.withResolvers<null>();
    const secondGate = Promise.withResolvers<null>();

    const firstDatabase = asDatabase({ marker: "worker-request-one" });
    const secondDatabase = asDatabase({ marker: "worker-request-two" });

    const first = withRequestAuth(config, firstDatabase, async () => {
      expect(getAuthDatabase()).toBe(firstDatabase);
      firstGate.resolve(null);
      await secondGate.promise;
      expect(getAuthDatabase()).toBe(firstDatabase);
    });

    const second = withRequestAuth(config, secondDatabase, async () => {
      expect(getAuthDatabase()).toBe(secondDatabase);
      secondGate.resolve(null);
      await firstGate.promise;
      expect(getAuthDatabase()).toBe(secondDatabase);
    });

    await Promise.all([first, second]);

    expect(mocks.drizzleAdapter).toHaveBeenCalledTimes(2);
    expect(() => getAuthDatabase()).toThrow("Auth is not configured");
  });

  it("keeps the configured local auth instance outside a request scope", async () => {
    const localDatabase = asDatabase({ marker: "local-development" });
    configureAuth(config, localDatabase);

    expect(getAuthDatabase()).toBe(localDatabase);

    const requestDatabase = asDatabase({ marker: "worker-request" });
    await withRequestAuth(config, requestDatabase, () => {
      expect(getAuthDatabase()).toBe(requestDatabase);
      return Promise.resolve(null);
    });

    expect(getAuthDatabase()).toBe(localDatabase);
  });
});
