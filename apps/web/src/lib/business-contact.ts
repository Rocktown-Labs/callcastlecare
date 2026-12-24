const rawPhone = (import.meta.env.VITE_BUSINESS_PHONE ?? "").trim();

export const businessContact = {
  helpPath: "/help",
  phone: rawPhone.length > 0 ? rawPhone : null,
  supportEmail: "help@callcastlecare.com",
} as const;

/** Build a dialable `tel:` link, or null when no phone number is configured. */
export const getTelHref = (
  phone: string | null | undefined = businessContact.phone
) => {
  if (!phone) {
    return null;
  }
  const digits = phone.replaceAll(/[^\d+]/gu, "");
  return digits.length > 0 ? `tel:${digits}` : null;
};

/** Shared LocalBusiness contact fields so phone support can turn on sitewide. */
export const getBusinessContactJsonLd = (siteUrl: string) => ({
  contactPoint: [
    {
      "@type": "ContactPoint",
      contactType: "customer support",
      email: businessContact.supportEmail,
      url: `${siteUrl}${businessContact.helpPath}`,
      ...(businessContact.phone ? { telephone: businessContact.phone } : {}),
    },
  ],
  email: businessContact.supportEmail,
  ...(businessContact.phone ? { telephone: businessContact.phone } : {}),
});
