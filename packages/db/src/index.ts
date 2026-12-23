import { AsyncLocalStorage } from "node:async_hooks";

import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";

import * as schema from "./schema";

export * from "drizzle-orm";

export type Database = ReturnType<typeof createDb>;

interface DatabaseScope {
  client?: ReturnType<typeof postgres>;
  databaseUrl: string;
  db?: Database;
}

const databaseScopeStorage = new AsyncLocalStorage<DatabaseScope>();

let configuredUrl: string | undefined;
let dbInstance: Database | undefined;

const buildClient = (databaseUrl: string) =>
  postgres(databaseUrl, {
    fetch_types: false,
    max: 1,
    prepare: false,
  });

export const runWithDatabaseScope = async <T>(
  databaseUrl: string,
  operation: () => Promise<T>,
  options?: { deferCleanup?: (cleanup: Promise<void>) => void }
): Promise<T> => {
  const scope: DatabaseScope = { databaseUrl };
  try {
    return await databaseScopeStorage.run(scope, operation);
  } finally {
    if (scope.client) {
      const cleanup = scope.client.end({ timeout: 5 });
      if (options?.deferCleanup) {
        options.deferCleanup(cleanup);
      } else {
        await cleanup;
      }
    }
  }
};

export const configureDatabase = (databaseUrl: string): void => {
  if (dbInstance && configuredUrl === databaseUrl) {
    return;
  }

  configuredUrl = databaseUrl;
  const client = buildClient(databaseUrl);
  dbInstance = drizzle(client, { schema });
};

export const createDb = (databaseUrl: string) => {
  const client = buildClient(databaseUrl);
  return drizzle(client, { schema });
};

const resolveScopedDb = (): Database | undefined => {
  const scope = databaseScopeStorage.getStore();
  if (!scope) {
    return undefined;
  }

  if (!scope.db) {
    const client = buildClient(scope.databaseUrl);
    scope.client = client;
    scope.db = drizzle(client, { schema });
  }

  return scope.db;
};

export const db = new Proxy({} as Database, {
  get(_, property) {
    const target = resolveScopedDb() ?? dbInstance;
    if (!target) {
      throw new Error(
        "Database is not configured. Call configureDatabase(DATABASE_URL) before handling requests."
      );
    }

    const value = (target as unknown as Record<string | symbol, unknown>)[
      property
    ];

    if (typeof value === "function") {
      return value.bind(target);
    }

    return value;
  },
}) as Database;
