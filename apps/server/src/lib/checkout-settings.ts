import { db } from "@callcastlecare/db";
import { checkoutSettings } from "@callcastlecare/db/schema/index";

import { getFeatureSettings } from "./feature-settings";

export const defaultCheckoutSettings = {
  allowCashCheckout: true,
} as const;

export interface CheckoutSettings {
  allowCashCheckout: boolean;
}

export interface AdminCheckoutSettings extends CheckoutSettings {
  homesEnabled: boolean;
}

export const getCheckoutSettings = async (): Promise<CheckoutSettings> => {
  const row = await db.query.checkoutSettings
    .findFirst({ columns: { allowCashCheckout: true } })
    .catch(() => null);

  if (!row) {
    return {
      allowCashCheckout: defaultCheckoutSettings.allowCashCheckout,
    };
  }

  return {
    allowCashCheckout: row.allowCashCheckout,
  };
};

export const getAdminCheckoutSettings =
  async (): Promise<AdminCheckoutSettings> => {
    const [settings, features] = await Promise.all([
      getCheckoutSettings(),
      getFeatureSettings(),
    ]);
    return { ...settings, homesEnabled: features.homesEnabled };
  };

export const updateCheckoutSettings = async (input: {
  allowCashCheckout: boolean;
  homesEnabled?: boolean;
}): Promise<AdminCheckoutSettings> => {
  const homesUpdate =
    input.homesEnabled === undefined
      ? {}
      : { homesEnabled: input.homesEnabled };
  await db
    .insert(checkoutSettings)
    .values({
      allowCashCheckout: input.allowCashCheckout,
      id: 1,
      ...homesUpdate,
    })
    .onConflictDoUpdate({
      set: {
        allowCashCheckout: input.allowCashCheckout,
        updatedAt: new Date(),
        ...homesUpdate,
      },
      target: checkoutSettings.id,
    });

  const features = await getFeatureSettings();
  return {
    allowCashCheckout: input.allowCashCheckout,
    homesEnabled: features.homesEnabled,
  };
};
