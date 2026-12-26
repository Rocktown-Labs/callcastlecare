import { db } from "@callcastlecare/db";
import { checkoutSettings } from "@callcastlecare/db/schema/index";

export interface FeatureSettings {
  homesEnabled: boolean;
}

/**
 * CastleCare Homes stays hidden unless an administrator has turned it on.
 * Reads only the Homes column so a server deployed before migration 0026 (or
 * any database error) fails closed instead of exposing Homes or breaking the
 * other checkout settings.
 */
export const getFeatureSettings = async (): Promise<FeatureSettings> => {
  try {
    const [row] = await db
      .select({ homesEnabled: checkoutSettings.homesEnabled })
      .from(checkoutSettings)
      .limit(1);
    return { homesEnabled: row?.homesEnabled === true };
  } catch {
    return { homesEnabled: false };
  }
};
