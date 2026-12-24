import { AsyncLocalStorage } from "node:async_hooks";

import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";

import * as schema from "./schema";

export * from "drizzle-orm";

export type Database = ReturnType<typeof createDb>;

let configuredUrl: string | undefined;
let dbInstance: Database | undefined;
const requestDatabase = new AsyncLocalStorage<Database>();

const buildClient = (databaseUrl: string) =>
  postgres(databaseUrl, { max: 1, prepare: false });

const buildDb = (client: ReturnType<typeof postgres>) =>
  drizzle(client, { schema });

/**
 * Local Node development keeps a single client across requests. Cloudflare
 * Workers must use withRequestDatabase() instead because a client created for
 * one request cannot be reused by another request in the same isolate.
 */
export const configureDatabase = (databaseUrl: string): void => {
  if (dbInstance && configuredUrl === databaseUrl) {
    return;
  }

  configuredUrl = databaseUrl;
  dbInstance = buildDb(buildClient(databaseUrl));
};

/**
 * Create a fresh Postgres client scoped to one Worker request or queue batch.
 * Workers cleans up the connection when the invocation finishes.
 */
export const withRequestDatabase = async <T>(
  databaseUrl: string,
  action: (database: Database) => Promise<T>
): Promise<T> => {
  const client = buildClient(databaseUrl);
  const database = buildDb(client);
  try {
    // eslint-disable-next-line promise/prefer-await-to-callbacks -- AsyncLocalStorage.run requires a callback.
    return await requestDatabase.run(database, () => action(database));
  } finally {
    try {
      await client.end({ timeout: 5 });
    } catch {
      // The Worker runtime discards any socket left open at invocation end.
    }
  }
};

export const createDb = (databaseUrl: string) =>
  buildDb(buildClient(databaseUrl));

const getActiveDatabase = () => requestDatabase.getStore() ?? dbInstance;

export const db = new Proxy({} as Database, {
  get(_, property) {
    const activeDatabase = getActiveDatabase();
    if (!activeDatabase) {
      throw new Error(
        "Database is not configured. Call configureDatabase(DATABASE_URL) or withRequestDatabase() before handling requests."
      );
    }

    const value = (
      activeDatabase as unknown as Record<string | symbol, unknown>
    )[property];

    if (typeof value === "function") {
      return value.bind(activeDatabase);
    }

    return value;
  },
}) as Database;
