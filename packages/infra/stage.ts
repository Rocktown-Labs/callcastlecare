export const WEB_DOMAIN = "callcastlecare.com";
export const WEB_WWW_DOMAIN = `www.${WEB_DOMAIN}`;
export const API_DOMAIN = `api.${WEB_DOMAIN}`;
export const WEB_ORIGIN = `https://${WEB_DOMAIN}`;
export const API_ORIGIN = `https://${API_DOMAIN}`;
export const DEFAULT_PARENT_STAGE = "live_ubuntu";

const PREVIEW_STAGE_PATTERN = /^pr-\d+$/u;

export const isPreviewStage = (stage: string): boolean =>
  PREVIEW_STAGE_PATTERN.test(stage);

export const isProductionStage = (stage: string): boolean =>
  stage === "live_ubuntu" || stage === "production";

export const getPreviewName = (stage: string): string => {
  const normalized = stage
    .toLowerCase()
    .replaceAll(/[^a-z0-9-]+/gu, "-")
    .replaceAll(/^-+|-+$/gu, "");
  return normalized.length > 0 ? normalized : "preview";
};

export const getPreviewWebOrigin = (stage: string): string =>
  `https://${getPreviewName(stage)}.${WEB_DOMAIN}`;

export const getPreviewApiOrigin = (stage: string): string =>
  `https://${getPreviewName(stage)}.${API_DOMAIN}`;

export const getCorsOrigins = (stage: string, configured?: string): string => {
  if (configured && configured.trim().length > 0) {
    return configured.trim();
  }
  if (isPreviewStage(stage)) {
    return getPreviewWebOrigin(stage);
  }
  return WEB_ORIGIN;
};

export const getStripeWebhookOrigin = (
  stage: string,
  configured?: string
): string => {
  if (configured && configured.trim().length > 0) {
    return configured.trim();
  }
  if (isPreviewStage(stage)) {
    return getPreviewApiOrigin(stage);
  }
  return API_ORIGIN;
};

const nonEmpty = (value: string | undefined): string | undefined => {
  const trimmed = value?.trim();
  return trimmed && trimmed.length > 0 ? trimmed : undefined;
};

export const getHyperdriveId = (
  stage: string,
  env: Record<string, string | undefined> = process.env
): string | undefined =>
  isPreviewStage(stage)
    ? (nonEmpty(env.PREVIEW_HYPERDRIVE_ID) ?? nonEmpty(env.HYPERDRIVE_ID))
    : nonEmpty(env.HYPERDRIVE_ID);
