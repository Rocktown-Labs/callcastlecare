import { createHash, randomBytes, timingSafeEqual } from "node:crypto";

const TOKEN_BYTES = 32;

export const hashQuoteAccessToken = (token: string) =>
  createHash("sha256").update(token, "utf-8").digest("hex");

export const createQuoteAccessToken = () =>
  randomBytes(TOKEN_BYTES).toString("base64url");

export const isQuoteAccessTokenValid = (
  token: string | null | undefined,
  storedHash: string | null | undefined
) => {
  if (!token || !storedHash) {
    return false;
  }
  const candidate = Buffer.from(hashQuoteAccessToken(token), "hex");
  const expected = Buffer.from(storedHash, "hex");
  return (
    candidate.length === expected.length && timingSafeEqual(candidate, expected)
  );
};
