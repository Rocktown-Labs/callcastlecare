import { useQuery } from "@tanstack/react-query";

import { getServerUrl } from "./server-url";

export interface HomeFeatures {
  homesEnabled: boolean;
}

/**
 * CastleCare Homes is off unless an administrator enables it. Any failure to
 * read the setting keeps Homes hidden.
 */
export const fetchHomeFeatures = async (): Promise<HomeFeatures> => {
  try {
    const response = await fetch(
      new URL("/api/v1/checkout/features", getServerUrl()),
      { cache: "no-store" }
    );
    if (!response.ok) {
      return { homesEnabled: false };
    }
    const payload = (await response.json()) as Partial<HomeFeatures>;
    return { homesEnabled: payload.homesEnabled === true };
  } catch {
    return { homesEnabled: false };
  }
};

export const homeFeaturesQueryKey = ["home-features"] as const;

export const useHomeFeatures = () => {
  const query = useQuery({
    queryFn: fetchHomeFeatures,
    queryKey: homeFeaturesQueryKey,
    staleTime: 60_000,
  });
  return query.data?.homesEnabled === true;
};
