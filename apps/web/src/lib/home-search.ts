import { z } from "zod";

const MAX_STATE_PARAM_LENGTH = 64;

/**
 * `?state=TX` (or `?state=Texas`) previews another state's service-area
 * content. Anything that is not a short string is dropped to `undefined`
 * instead of throwing out of validateSearch, so `/?state=Texas` (or a bad
 * value) still renders the homepage and falls back to geo or Arkansas.
 */
const stateParamSchema = z
  .unknown()
  .optional()
  .transform((value): string | undefined => {
    if (typeof value !== "string") {
      return undefined;
    }
    const trimmed = value.trim();
    if (trimmed.length === 0 || trimmed.length > MAX_STATE_PARAM_LENGTH) {
      return undefined;
    }
    return trimmed;
  });

/** Homepage search params; never throws on malformed values. */
export const homeSearchSchema = z.object({
  state: stateParamSchema,
});

/** Input accepted by the visitor-region server function; never throws. */
export const visitorRegionInputSchema = z
  .object({ state: stateParamSchema })
  .optional();
