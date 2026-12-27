export const resolveDatabaseUrl = (
  environment: Record<string, unknown>
): string | undefined => {
  const binding = environment.HYPERDRIVE;
  if (
    typeof binding === "object" &&
    binding !== null &&
    "connectionString" in binding &&
    typeof binding.connectionString === "string" &&
    binding.connectionString.length > 0
  ) {
    return binding.connectionString;
  }

  const databaseUrl = environment.DATABASE_URL;
  return typeof databaseUrl === "string" && databaseUrl.length > 0
    ? databaseUrl
    : undefined;
};

export const hasDatabaseRuntimeBinding = (
  environment: Record<string, unknown>
): boolean =>
  (typeof environment.HYPERDRIVE === "object" &&
    environment.HYPERDRIVE !== null) ||
  typeof environment.DATABASE_URL === "string";
