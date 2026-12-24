import { serve } from "@hono/node-server";

import { app } from "./app";
import { createDevMediaBucket } from "./lib/dev-media-bucket";

const port = Number(process.env.PORT ?? 3000);
const devBindings = { MEDIA_BUCKET: createDevMediaBucket() };

serve(
  {
    fetch: (request) => app.fetch(request, devBindings),
    port,
  },
  (info: { port: number }) => {
    console.log(`Server is running on http://localhost:${info.port}`);
  }
);
