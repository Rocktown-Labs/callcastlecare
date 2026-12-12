import { db } from "@callcastlecare/db";

export const getFeatureSettings = async () => {
  const row = await db.query.checkoutSettings.findFirst();
  return { homesEnabled: row?.homesEnabled ?? true };
};
