import { db, runWithDatabaseScope } from "@callcastlecare/db";
import { env as validatedEnv } from "@callcastlecare/env/server";
import { describe, expect, it } from "vitest";

import { app } from "../app";

describe("Hyperdrive runtime env and per-request database scope", () => {
  it("handles a Worker request with HYPERDRIVE and no DATABASE_URL", async () => {
    const response = await app.request(
      "/api/v1/health",
      {},
      {
        BETTER_AUTH_SECRET: "test-secret-value-at-least-32-chars!!",
        BETTER_AUTH_URL: "https://pr-51.api.callcastlecare.com",
        CORS_ORIGIN: "https://pr-51.callcastlecare.com",
        HYPERDRIVE: {
          connectionString: "postgres://user:pass@localhost:5432/castlecare",
        },
        NODE_ENV: "production",
      }
    );

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({ ok: true });
    expect(validatedEnv.DATABASE_URL).toBe(
      "postgres://user:pass@localhost:5432/castlecare"
    );
  });

  it("isolates and cleans up per-request database scope", async () => {
    let deferred: Promise<void> | undefined;

    const result = await runWithDatabaseScope(
      "postgres://user:pass@localhost:5432/castlecare_scope",
      async () => {
        await Promise.resolve();
        expect(typeof db.query).toBe("object");
        return "ok";
      },
      {
        deferCleanup: (cleanup) => {
          deferred = cleanup;
        },
      }
    );

    expect(result).toBe("ok");
    await deferred;
  });
});
