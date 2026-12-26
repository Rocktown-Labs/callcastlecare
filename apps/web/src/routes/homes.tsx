import { createFileRoute, notFound, redirect } from "@tanstack/react-router";

import { fetchHomeFeatures } from "@/lib/home-features";

export const Route = createFileRoute("/homes")({
  beforeLoad: async () => {
    const features = await fetchHomeFeatures();
    if (!features.homesEnabled) {
      throw notFound();
    }
    throw redirect({ hash: "homes", to: "/" });
  },
});
