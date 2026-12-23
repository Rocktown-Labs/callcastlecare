export interface ResolvedWorkerRuntimeEnv {
  databaseUrl: string | undefined;
  isWorkerEnv: boolean;
  runtimeEnv: Record<string, string | undefined>;
}

const getNonEmptyString = (value: unknown): string | undefined =>
  typeof value === "string" && value.length > 0 ? value : undefined;

export const resolveWorkerRuntimeEnv = (
  incomingEnv: Record<string, unknown> | undefined
): ResolvedWorkerRuntimeEnv => {
  const hyperdrive = incomingEnv?.HYPERDRIVE as
    | { connectionString?: unknown }
    | undefined;
  const hyperdriveUrl = getNonEmptyString(hyperdrive?.connectionString);

  const isWorkerEnv = Boolean(
    incomingEnv &&
    (hyperdriveUrl !== undefined ||
      typeof incomingEnv.DATABASE_URL === "string" ||
      typeof incomingEnv.BETTER_AUTH_SECRET === "string")
  );

  const baseEnv = isWorkerEnv
    ? (incomingEnv as Record<string, string | undefined>)
    : process.env;

  const databaseUrl = hyperdriveUrl ?? getNonEmptyString(baseEnv.DATABASE_URL);
  const runtimeEnv = databaseUrl
    ? { ...baseEnv, DATABASE_URL: databaseUrl }
    : baseEnv;

  return {
    databaseUrl,
    isWorkerEnv,
    runtimeEnv,
  };
};
