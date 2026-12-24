import { configureDatabase, db, withRequestDatabase } from "@callcastlecare/db";
import { describe, expect, it } from "vitest";

const getSession = () => (db as unknown as { session: unknown }).session;

describe("request-scoped database client", () => {
  it("keeps concurrent request scopes isolated and discards clients afterward", async () => {
    const firstGate = Promise.withResolvers<null>();
    const secondGate = Promise.withResolvers<null>();

    let firstSession: unknown;
    let secondSession: unknown;

    const first = withRequestDatabase(
      "postgres://worker-request-one@127.0.0.1:1/one",
      async () => {
        const session = getSession();
        firstSession = session;
        firstGate.resolve(null);
        await secondGate.promise;
        expect(getSession()).toBe(session);
      }
    );

    const second = withRequestDatabase(
      "postgres://worker-request-two@127.0.0.1:1/two",
      async () => {
        const session = getSession();
        secondSession = session;
        secondGate.resolve(null);
        await firstGate.promise;
        expect(getSession()).toBe(session);
      }
    );

    await Promise.all([first, second]);

    expect(firstSession).not.toBe(secondSession);
    expect(() => getSession()).toThrow("Database is not configured");
  });

  it("keeps the cached local client for code outside a request scope", async () => {
    configureDatabase("postgres://local-development@127.0.0.1:1/local");

    const localSession = getSession();
    expect(getSession()).toBe(localSession);

    await withRequestDatabase(
      "postgres://worker-request@127.0.0.1:1/worker",
      () => {
        expect(getSession()).not.toBe(localSession);
        return Promise.resolve(null);
      }
    );

    expect(getSession()).toBe(localSession);
  });
});
