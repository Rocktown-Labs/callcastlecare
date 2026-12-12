import { db } from "@callcastlecare/db";
import { checkoutSettings } from "@callcastlecare/db/schema/index";

import { getFeatureSettings } from "./feature-settings";

export const defaultCheckoutSettings = {
  allowCashCheckout: true,
} as const;

export interface CheckoutSettings {
  allowCashCheckout: boolean;
  homesEnabled: boolean;
}

export const getCheckoutSettings = async (): Promise<CheckoutSettings> => {
  const row = await db.query.checkoutSettings.findFirst();

  if (!row) {
    return {
      allowCashCheckout: defaultCheckoutSettings.allowCashCheckout,
      homesEnabled: true,
    };
  }

  return {
    allowCashCheckout: row.allowCashCheckout,
    homesEnabled: row.homesEnabled ?? true,
  };
};

export const updateCheckoutSettings = async (input: {
  allowCashCheckout: boolean;
  homesEnabled?: boolean;
}): Promise<CheckoutSettings> => {
  await db
    .insert(checkoutSettings)
    .values({
      allowCashCheckout: input.allowCashCheckout,
      homesEnabled: input.homesEnabled,
      id: 1,
    })
    .onConflictDoUpdate({
      set: {
        allowCashCheckout: input.allowCashCheckout,
        homesEnabled: input.homesEnabled,
        updatedAt: new Date(),
      },
      target: checkoutSettings.id,
    });

  const features = await getFeatureSettings();
  return {
    allowCashCheckout: input.allowCashCheckout,
    homesEnabled: features.homesEnabled,
  };
};
