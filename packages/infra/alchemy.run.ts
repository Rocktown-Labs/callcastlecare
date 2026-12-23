import * as Alchemy from "alchemy";
import * as Cloudflare from "alchemy/Cloudflare";
import * as RemovalPolicy from "alchemy/RemovalPolicy";
import * as Config from "effect/Config";
import * as Effect from "effect/Effect";

import {
  API_DOMAIN,
  DEFAULT_PARENT_STAGE,
  WEB_DOMAIN,
  WEB_WWW_DOMAIN,
  getCorsOrigins,
  getHyperdriveId,
  getPreviewName,
  getStripeWebhookOrigin,
  isPreviewStage,
  isProductionStage,
} from "./stage";

const createSharedEnv = (
  stage: string,
  options: { hasHyperdrive: boolean }
) => {
  const hasDatabaseUrl = Boolean(
    process.env.DATABASE_URL && process.env.DATABASE_URL.length > 0
  );

  return {
    ADMIN_EMAIL: Config.String("ADMIN_EMAIL").pipe(
      Config.withDefault("cg@rocktownlabs.com")
    ),
    BETTER_AUTH_SECRET: Config.Redacted("BETTER_AUTH_SECRET"),
    BETTER_AUTH_URL: Cloudflare.Worker.URL,
    CORS_ORIGIN: Config.String("CORS_ORIGIN").pipe(
      Config.withDefault(getCorsOrigins(stage))
    ),
    ...(options.hasHyperdrive && !hasDatabaseUrl
      ? {}
      : { DATABASE_URL: Config.Redacted("DATABASE_URL") }),
    GOOGLE_CLIENT_ID: Config.String("GOOGLE_CLIENT_ID").pipe(
      Config.withDefault("")
    ),
    GOOGLE_CLIENT_SECRET: Config.String("GOOGLE_CLIENT_SECRET").pipe(
      Config.withDefault("")
    ),
    LOG_LEVEL: Config.String("LOG_LEVEL").pipe(Config.withDefault("info")),
    NODE_ENV: Config.String("NODE_ENV").pipe(Config.withDefault("production")),
    PLATFORM_FEE_BPS: Config.String("PLATFORM_FEE_BPS").pipe(
      Config.withDefault("0")
    ),
    PROVIDER_PAYOUT_BPS: Config.String("PROVIDER_PAYOUT_BPS").pipe(
      Config.withDefault("6000")
    ),
    RADAR_API_KEY: Config.String("RADAR_API_KEY").pipe(Config.withDefault("")),
    RAPIDAPI_KEY: Config.String("RAPIDAPI_KEY").pipe(Config.withDefault("")),
    RAPIDAPI_ZILLOW_HOST: Config.String("RAPIDAPI_ZILLOW_HOST").pipe(
      Config.withDefault("")
    ),
    RENTCAST_API_KEY: Config.String("RENTCAST_API_KEY").pipe(
      Config.withDefault("")
    ),
    RESEND_API_KEY: Config.String("RESEND_API_KEY").pipe(
      Config.withDefault("")
    ),
    RESEND_WEBHOOK_SECRET: Config.String("RESEND_WEBHOOK_SECRET").pipe(
      Config.withDefault("")
    ),
    STRIPE_BILLING_WEBHOOK_SECRET: Config.String(
      "STRIPE_BILLING_WEBHOOK_SECRET"
    ).pipe(Config.withDefault("")),
    STRIPE_COMMERCE_WEBHOOK_SECRET: Config.String(
      "STRIPE_COMMERCE_WEBHOOK_SECRET"
    ).pipe(Config.withDefault("")),
    STRIPE_CONNECT_WEBHOOK_SECRET: Config.String(
      "STRIPE_CONNECT_WEBHOOK_SECRET"
    ).pipe(Config.withDefault("")),
    STRIPE_PRICE_BASIC_MONTHLY: Config.String(
      "STRIPE_PRICE_BASIC_MONTHLY"
    ).pipe(Config.withDefault("")),
    STRIPE_PUBLISHABLE_KEY: Config.String("STRIPE_PUBLISHABLE_KEY").pipe(
      Config.withDefault("")
    ),
    STRIPE_SECRET_KEY: Config.String("STRIPE_SECRET_KEY").pipe(
      Config.withDefault("")
    ),
    STRIPE_WEBHOOK_BASE_URL: Config.String("STRIPE_WEBHOOK_BASE_URL").pipe(
      Config.withDefault(getStripeWebhookOrigin(stage))
    ),
    STRIPE_WEBHOOK_PUBLIC_URL: Config.String("STRIPE_WEBHOOK_PUBLIC_URL").pipe(
      Config.withDefault(getStripeWebhookOrigin(stage))
    ),
    STRIPE_WEBHOOK_SECRET: Config.String("STRIPE_WEBHOOK_SECRET").pipe(
      Config.withDefault("")
    ),
  };
};

export const server = Cloudflare.Worker(
  "castlecare-server",
  Effect.gen(function* castlecareServer() {
    const { stage } = yield* Alchemy.Stack;
    const previewStage = isPreviewStage(stage);
    const productionStage = isProductionStage(stage);
    const parentStage =
      process.env.ALCHEMY_PARENT_STAGE || DEFAULT_PARENT_STAGE;

    const mediaBucket = previewStage
      ? Cloudflare.R2.Bucket.ref("media", { stage: parentStage })
      : yield* Cloudflare.R2.Bucket("media", {
          cors: [
            {
              allowedHeaders: ["content-type"],
              allowedMethods: ["GET", "PUT"],
              allowedOrigins: ["*"],
            },
          ],
        }).pipe(RemovalPolicy.retain(productionStage));

    const jobQueue = previewStage
      ? Cloudflare.Queues.Queue.ref("jobs", { stage: parentStage })
      : yield* Cloudflare.Queues.Queue("jobs").pipe(
          RemovalPolicy.retain(productionStage)
        );

    const hyperdriveId = getHyperdriveId(stage);
    const env = {
      ...createSharedEnv(stage, { hasHyperdrive: Boolean(hyperdriveId) }),
      MEDIA_BUCKET: mediaBucket,
      QUEUE: jobQueue,
    };

    if (previewStage) {
      const parentServer = yield* Cloudflare.Worker.ref("castlecare-server", {
        stage: parentStage,
      });
      const prNumber = process.env.PULL_REQUEST;

      return {
        compatibility: {
          flags: ["nodejs_compat"],
        },
        env,
        main: "../../apps/server/src/worker.ts",
        preview: {
          name: getPreviewName(stage),
          of: parentServer,
          ...(prNumber ? { message: `PR #${prNumber}` } : {}),
        },
      };
    }

    return {
      compatibility: {
        flags: ["nodejs_compat"],
      },
      dev: {
        port: 3000,
      },
      domain: {
        name: API_DOMAIN,
        previews: true,
      },
      env,
      main: "../../apps/server/src/worker.ts",
      name: "castlecare-server",
    };
  })
);

export type ServerEnv = Cloudflare.InferEnv<typeof server>;

export default Alchemy.Stack(
  "callcastlecare",
  {
    providers: Cloudflare.providers(),
    state: Cloudflare.state(),
  },
  Effect.gen(function* callcastlecare() {
    const { stage } = yield* Alchemy.Stack;
    const previewStage = isPreviewStage(stage);
    const productionStage = isProductionStage(stage);
    const parentStage =
      process.env.ALCHEMY_PARENT_STAGE || DEFAULT_PARENT_STAGE;

    const serverWorker = yield* server.pipe(
      RemovalPolicy.retain(productionStage)
    );

    const hyperdriveId = getHyperdriveId(stage);
    if (hyperdriveId) {
      yield* serverWorker.bind("hyperdrive", {
        bindings: [
          {
            id: hyperdriveId,
            name: "HYPERDRIVE",
            type: "hyperdrive",
          },
        ],
      });
    }

    const webWorker = previewStage
      ? yield* Cloudflare.Website.Vite("web", {
          compatibility: {
            flags: ["nodejs_compat"],
          },
          env: {
            VITE_NOINDEX: "true",
            VITE_SERVER_URL: serverWorker.url.as<string>(),
          },
          preview: {
            name: getPreviewName(stage),
            of: yield* Cloudflare.Worker.ref("web", { stage: parentStage }),
            ...(process.env.PULL_REQUEST
              ? { message: `PR #${process.env.PULL_REQUEST}` }
              : {}),
          },
          rootDir: "../../apps/web",
        })
      : yield* Cloudflare.Website.Vite("web", {
          compatibility: {
            flags: ["nodejs_compat"],
          },
          dev: {
            port: 3001,
          },
          domain: {
            name: WEB_DOMAIN,
            previews: true,
            redirects: [WEB_WWW_DOMAIN],
          },
          env: {
            VITE_NOINDEX: "false",
            VITE_SERVER_URL: serverWorker.url.as<string>(),
          },
          name: "castlecare-web",
          rootDir: "../../apps/web",
        }).pipe(RemovalPolicy.retain(productionStage));

    return {
      serverUrl: serverWorker.url,
      webUrl: webWorker.url,
    };
  })
);
