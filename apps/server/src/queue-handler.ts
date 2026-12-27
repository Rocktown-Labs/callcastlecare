import { withRequestAuth } from "@callcastlecare/auth";
import type { AuthConfig } from "@callcastlecare/auth";
import { withRequestDatabase } from "@callcastlecare/db";
import { setRuntimeEnvSource } from "@callcastlecare/env/server";
import type { ExportedHandlerQueueHandler } from "@cloudflare/workers-types";

import { resolveDatabaseUrl } from "./lib/database-url";
import { logger } from "./lib/logger";
import { configureQueue } from "./lib/queue";
import type { QueueMessageEnvelope } from "./lib/queue";
import type { AppEnv } from "./types";
import { runDispatchRetryWorkflow } from "./workflows/dispatch-retry";
import type { DispatchRetryPayload } from "./workflows/dispatch-retry";
import { runOutboxDeliveryWorkflow } from "./workflows/outbox-delivery";
import type { OutboxDeliveryPayload } from "./workflows/outbox-delivery";
import { runTipReleaseWorkflow } from "./workflows/tip-release";
import type { TipReleasePayload } from "./workflows/tip-release";

const handleMessage = async (envelope: QueueMessageEnvelope<unknown>) => {
  switch (envelope.topic) {
    case "dispatch_retry": {
      await runDispatchRetryWorkflow(envelope.payload as DispatchRetryPayload);
      break;
    }
    case "outbox_delivery": {
      await runOutboxDeliveryWorkflow(
        envelope.payload as OutboxDeliveryPayload
      );
      break;
    }
    case "tip_release": {
      await runTipReleaseWorkflow(envelope.payload as TipReleasePayload);
      break;
    }
    default: {
      logger.warn({ topic: envelope.topic }, "queue:unknown_topic");
    }
  }
};

export const handleQueueBatch: ExportedHandlerQueueHandler<
  AppEnv["Bindings"],
  QueueMessageEnvelope<unknown>
> = async (batch, env) => {
  const record = env as unknown as Record<string, unknown>;
  const databaseUrl = resolveDatabaseUrl(record);

  if (!databaseUrl) {
    logger.error(
      "database binding is not configured in the runtime environment"
    );
    batch.retryAll();
    return;
  }

  try {
    await withRequestDatabase(databaseUrl, async (database) => {
      configureQueue(record.QUEUE as Queue | undefined);
      setRuntimeEnvSource(record as Record<string, string | undefined>);

      await withRequestAuth(
        record as unknown as AuthConfig,
        database,
        async () => {
          await Promise.all(
            batch.messages.map(async (message) => {
              try {
                await handleMessage(message.body);
              } catch (error) {
                logger.error(
                  {
                    error:
                      error instanceof Error ? error.message : String(error),
                    messageId: message.id,
                    topic: message.body.topic,
                  },
                  "queue:message:failed"
                );
                message.retry();
              }
            })
          );
        }
      );
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    logger.error({ error: message }, "queue:configuration_failed");
    batch.retryAll();
  }
};
