import { z } from "zod";

const homeModelIds = ["residential", "commercial", "multi-unit"] as const;
const homeColorIds = ["white", "earth", "slate", "blue"] as const;

/** Added to the home price when the customer wants an empty container. */
export const HOME_EMPTY_CONTAINER_PRICE_CENTS = 800_000;

export const homeConfigurationSchema = z.object({
  color: z.enum(homeColorIds),
  emptyContainer: z.boolean(),
  model: z.enum(homeModelIds),
});
export type HomeConfiguration = z.infer<typeof homeConfigurationSchema>;
export const homeModels = [
  {
    description: "Our signature 1 bed, 1 bath residential unit",
    id: "residential",
    name: "Residential",
    priceCents: 4_000_000,
  },
  {
    description: "Versatile commercial space for small businesses",
    id: "commercial",
    name: "Commercial",
    priceCents: 6_500_000,
  },
  {
    description: "Efficient multi-family living spaces",
    id: "multi-unit",
    name: "Multi-Unit",
    priceCents: 8_500_000,
  },
] as const satisfies readonly {
  description: string;
  id: (typeof homeModelIds)[number];
  name: string;
  priceCents: number;
}[];
export const homeColors = [
  { id: "white", name: "Standard White", priceCents: 0 },
  { id: "earth", name: "Earth Tone", priceCents: 50_000 },
  { id: "slate", name: "Modern Slate", priceCents: 50_000 },
  { id: "blue", name: "Colonial Blue", priceCents: 70_000 },
] as const satisfies readonly {
  id: (typeof homeColorIds)[number];
  name: string;
  priceCents: number;
}[];
const findCatalogEntry = <T extends { id: string }>(
  entries: readonly T[],
  id: string
) => {
  const entry = entries.find((item) => item.id === id);
  if (!entry) {
    // Never fall back to another option's price.
    throw new Error(`Unknown CastleCare Homes option: ${id}`);
  }
  return entry;
};

export const getHomePriceCents = (input: HomeConfiguration) => {
  const configuration = homeConfigurationSchema.parse(input);
  const model = findCatalogEntry(homeModels, configuration.model);
  const color = findCatalogEntry(homeColors, configuration.color);
  return (
    model.priceCents +
    color.priceCents +
    (configuration.emptyContainer ? HOME_EMPTY_CONTAINER_PRICE_CENTS : 0)
  );
};
