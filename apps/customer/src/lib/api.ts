import type { z } from "zod";

import { API_ORIGIN, authClient } from "@/lib/auth-client";

export class ApiError extends Error {
  readonly status: number;

  constructor(status: number, path: string) {
    super(`CastleCare API ${status} on ${path}`);
    this.name = "ApiError";
    this.status = status;
  }
}

/** Session cookie for API calls; Better Auth keeps it in SecureStore. */
export const getAuthHeaders = (): Record<string, string> => {
  const cookie = authClient.getCookie();
  return cookie ? { Cookie: cookie } : {};
};

/** Calls the customer API and checks the response against a schema. */
export const apiRequest = async <Schema extends z.ZodType>(
  path: string,
  schema: Schema,
  init: RequestInit = {}
): Promise<z.infer<Schema>> => {
  const response = await fetch(`${API_ORIGIN}/api/v1${path}`, {
    ...init,
    credentials: "omit",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
      ...getAuthHeaders(),
      ...init.headers,
    },
  });
  if (!response.ok) {
    throw new ApiError(response.status, path);
  }
  return schema.parse(await response.json());
};

/** Private visit photos are served to the signed-in customer only. */
export const getPrivateMediaSource = (storagePath: string) => {
  const url = new URL(`${API_ORIGIN}/api/v1/media/private`);
  url.searchParams.set("pathname", storagePath);
  return { headers: getAuthHeaders(), uri: url.toString() };
};
