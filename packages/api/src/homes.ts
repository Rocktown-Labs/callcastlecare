import { z } from "zod";

export const homeConfigurationSchema = z.object({
  color: z.enum(["white", "earth", "slate", "blue"]),
  emptyContainer: z.boolean(),
  model: z.enum(["residential", "commercial", "multi-unit"]),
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
] as const;
export const homeColors = [
  { id: "white", name: "Standard White", priceCents: 0 },
  { id: "earth", name: "Earth Tone", priceCents: 50_000 },
  { id: "slate", name: "Modern Slate", priceCents: 50_000 },
  { id: "blue", name: "Colonial Blue", priceCents: 70_000 },
] as const;
export const getHomePriceCents = (input: HomeConfiguration) => {
  const configuration = homeConfigurationSchema.parse(input);
  const model =
    homeModels.find((item) => item.id === configuration.model) ?? homeModels[0];
  const color =
    homeColors.find((item) => item.id === configuration.color) ?? homeColors[0];
  return (
    model.priceCents +
    color.priceCents +
    (configuration.emptyContainer ? 800_000 : 0)
  );
};
