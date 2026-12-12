import { useQuery } from "@tanstack/react-query";

import { getServerUrl } from "./server-url";

export const useHomeFeatures = () =>
  useQuery({
    queryFn: async () => {
      const response = await fetch(
        new URL("/api/v1/checkout/features", getServerUrl()),
        { cache: "no-store" }
      );
      if (!response.ok) {
        throw new Error("Unable to load Homes availability");
      }
      return (await response.json()) as { homesEnabled: boolean };
    },
    queryKey: ["home-features"],
    refetchInterval: 15_000,
    staleTime: 0,
  });
