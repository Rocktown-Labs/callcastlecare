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
  allowCashCheckout?: boolean;
  homesEnabled?: boolean;
}): Promise<AdminCheckoutSettings> => {
  const update = {
    ...(input.allowCashCheckout === undefined
      ? {}
      : { allowCashCheckout: input.allowCashCheckout }),
    ...(input.homesEnabled === undefined
      ? {}
      : { homesEnabled: input.homesEnabled }),
  };
  await db
    .insert(checkoutSettings)
    .values({ id: 1, ...update })
    .onConflictDoUpdate({
      set: { ...update, updatedAt: new Date() },
      target: checkoutSettings.id,
    });

  // Report the saved values; read only the settings this update left alone.
  const current = await getAdminCheckoutSettings();
  return {
    allowCashCheckout: input.allowCashCheckout ?? current.allowCashCheckout,
    homesEnabled: input.homesEnabled ?? current.homesEnabled,
  };
};
