import { expoClient } from "@better-auth/expo/client";
import { emailOTPClient } from "better-auth/client/plugins";
import { createAuthClient } from "better-auth/react";
import * as SecureStore from "expo-secure-store";

/** The production API; point EXPO_PUBLIC_SERVER_URL at a local server to test. */
export const API_ORIGIN =
  process.env.EXPO_PUBLIC_SERVER_URL ?? "https://api.callcastlecare.com";

/** Matches the scheme in app.json and the server's trusted origins. */
const APP_SCHEME = "callcastlecare";

export const authClient = createAuthClient({
  baseURL: API_ORIGIN,
  plugins: [
    expoClient({
      scheme: APP_SCHEME,
      storage: SecureStore,
      storagePrefix: APP_SCHEME,
    }),
    emailOTPClient(),
  ],
});
