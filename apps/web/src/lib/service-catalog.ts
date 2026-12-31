import { DRIVEWAY_TIER_CENTS } from "@callcastlecare/api";
import { Droplets, Grid2x2, Home, Ruler, Shirt, Sprout } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { z } from "zod";

export const serviceIdSchema = z.enum([
  "lawncare",
  "laundry",
  "window-washing",
  "pressure-washing",
]);

export type ServiceId = z.infer<typeof serviceIdSchema>;

export type PriceUnit = "order" | "pane" | "service" | "visit";

export interface ServiceCatalogItem {
  accentClassName: string;
  badge: string;
  cardPriceDetail?: string;
  ctaText: string;
  description: string;
  detailHeading: string;
  features: string[];
  icon: LucideIcon;
  id: ServiceId;
  image: string;
  included: string[];
  priceUnit: PriceUnit;
  seoDescription: string;
  shortName: string;
  startingPrice: number;
  subscriptionInfo: string;
  title: string;
}

export interface ServicePageFaq {
  answer: string;
  question: string;
}

export interface ServicePageStep {
  description: string;
  title: string;
}

export interface ServicePricingTier {
  description: string;
  name: string;
  price: string;
  priceValue: number;
}

export interface ServicePageContent {
  aiAnswer: string;
  bookingPrefill: string;
  cityExpansionNote: string;
  coverageLine?: string;
  faq: ServicePageFaq[];
  finalCta: string;
  finalCtaBody: string;
  headline: string;
  heroAlt: string;
  intro: string;
  localProof: string[];
  pricingNote?: string;
  pricingTiers?: ServicePricingTier[];
  primaryKeyword: string;
  process: ServicePageStep[];
  proofLine: string;
  quoteDetails: string[];
  secondaryKeyword: string;
  serviceArea: string;
}

export const centralArkansasArea = "Arkansas";

export const serviceCatalog: ServiceCatalogItem[] = [
  {
    accentClassName: "border-lime-400/30 bg-lime-400/10 text-lime-300",
    badge: "Groundskeeper",
    ctaText: "Explore Lawncare",
    description:
      "Eco-minded mowing, edge trimming, and cleanup for standard lots, larger yards, and commercial grounds.",
    detailHeading: "Grounds that look looked after, all season.",
    features: [
      "Precision mowing and clean edging",
      "Clipping, debris, and walkway cleanup",
      "Lot-size aware pricing for recurring plans",
      "Bi-weekly and monthly maintenance options",
    ],
    icon: Sprout,
    id: "lawncare",
    image: "/callcastlecare/media/lawn-care-rider-night.png",
    included: [
      "Mowing pattern matched to yard conditions",
      "String trim around fences and beds",
      "Blow-off for walkways, drives, and patios",
      "Photo updates after the job is wrapped",
    ],
    priceUnit: "service",
    seoDescription:
      "Book Lawn Care in Arkansas with CastleCare. Mowing, edging, cleanup, and recurring lawn maintenance plans.",
    shortName: "Lawn Care",
    startingPrice: 75,
    subscriptionInfo: "Bi-weekly care plans available",
    title: "Lawn Care",
  },
  {
    accentClassName: "border-sky-400/30 bg-sky-400/10 text-sky-300",
    badge: "Royal Wash",
    cardPriceDetail: "Bedding $125 per order, Supreme $399/mo",
    ctaText: "Explore Laundry",
    description:
      "Royal Wash $75 per order, Royal Wash + Bedding $125 per order, and Weekly Supreme $399/mo with pickup, wash, fold, and delivery.",
    detailHeading: "Fresh laundry, folded neatly, back at your door.",
    features: [
      "Royal Wash $75 per order",
      "Royal Wash + Bedding $125 per order",
      "Weekly Royal Wash Supreme $399/mo",
      "Extra load or bag +$50, extra comforter +$25",
    ],
    icon: Shirt,
    id: "laundry",
    image: "/callcastlecare/media/laundry-pickup-van.png",
    included: [
      "Sorted wash and fold service",
      "Doorstep pickup and drop-off",
      "Optional bedding and linen handling",
      "Delivery status updates by email or SMS",
    ],
    priceUnit: "order",
    seoDescription:
      "Schedule laundry pickup and delivery in Arkansas with CastleCare. Royal Wash $75 per order, Royal Wash + Bedding $125 per order, and Weekly Supreme $399/mo.",
    shortName: "Laundry",
    startingPrice: 75,
    subscriptionInfo: "Weekly Supreme plan $399/mo",
    title: "Laundry",
  },
  {
    accentClassName: "border-cyan-400/30 bg-cyan-400/10 text-cyan-300",
    badge: "Royal Pane",
    ctaText: "Explore Window Washing",
    description:
      "Crystal-clear glass care with estimates based on pane count, stories, screens, and finish level.",
    detailHeading: "Clear panes, clean tracks, brighter rooms.",
    features: [
      "Exterior-only or inside-and-out washing",
      "Pane count estimate during booking",
      "Multi-story ladder and safety handling",
      "Screen cleaning and photo verification",
    ],
    icon: Grid2x2,
    id: "window-washing",
    image: "/callcastlecare/media/window-washing-hero.png",
    included: [
      "Streak-free exterior glass wash",
      "Inside-and-out upgrade options",
      "Screen cleaning add-on",
      "Story and pane-count verification before checkout",
    ],
    priceUnit: "pane",
    seoDescription:
      "Book window washing in Arkansas with CastleCare. Exterior panes, inside-and-out cleaning, screens, and recurring glass care.",
    shortName: "Window Washing",
    startingPrice: 5,
    subscriptionInfo: "Monthly and bi-annual plans available",
    title: "Window Washing",
  },
  {
    accentClassName: "border-amber-400/30 bg-amber-400/10 text-amber-300",
    badge: "Curb Reset",
    ctaText: "Explore Pressure Washing",
    description:
      "Driveway pressure washing and low-pressure house soft wash across Central Arkansas with fixed prices by size.",
    detailHeading: "A cleaner driveway and a brighter house.",
    features: [
      "Driveway, front walkway, and porch washing",
      "Low-pressure soft wash for siding and trim",
      "Draw your driveway on an aerial view for a live price",
      "Package price when you book driveway and house together",
    ],
    icon: Droplets,
    id: "pressure-washing",
    // Placeholder art until a pressure washing photo is approved.
    image: "/callcastlecare/media/technician-van-night.png",
    included: [
      "Driveway, walkway, and porch surface cleaning",
      "Siding, trim, soffits, fascia, and foundation soft wash",
      "Photo review before the final invoice",
      "Back patio and gutter brightening add-ons",
    ],
    priceUnit: "visit",
    seoDescription:
      "Book driveway pressure washing and low-pressure house soft washing in Central Arkansas with CastleCare. Fixed prices by size, a $75 deposit today, and a $379 member seasonal tier.",
    shortName: "Pressure Washing",
    startingPrice: DRIVEWAY_TIER_CENTS.small / 100,
    subscriptionInfo: "$75 deposit today, $379 member seasonal tier",
    title: "Pressure Washing",
  },
];

export const serviceOptions = serviceCatalog.map(({ icon, id, shortName }) => ({
  icon,
  id,
  name: shortName,
}));

const serviceOrder = serviceCatalog.map(({ id }) => id);

export const sortServiceIds = (serviceIds: readonly ServiceId[]) =>
  serviceOrder.filter((serviceId) => serviceIds.includes(serviceId));

export const servicePageContent: Record<ServiceId, ServicePageContent> = {
  laundry: {
    aiAnswer:
      "CastleCare provides laundry pickup, wash and fold, and delivery in Arkansas. Royal Wash is $75 per order, Royal Wash + Bedding is $125 per order, and Royal Wash Supreme is $399/mo for a family of 3 to 4 with weekly bedding included. Extra load or bag is +$50 and extra comforter is +$25. Supreme members can pause or skip for a credit, with no rollover and no unlimited loads.",
    bookingPrefill:
      "The booking flow opens with Royal Wash selected. Choose bedding if you need it, pick a 2-hour pickup window, and add your contact details.",
    cityExpansionNote:
      "Royal Wash is built first for Arkansas, with the same booking workflow ready to expand as pickup coverage grows.",
    coverageLine:
      "Pickup and delivery for Little Rock, North Little Rock, Conway, Searcy, Cabot, Bryant, Maumelle, and nearby Arkansas towns.",
    faq: [
      {
        answer:
          "Royal Wash is $75 per order and Royal Wash + Bedding is $125 per order. Extra load or bag is +$50. Extra comforter is +$25.",
        question: "How much does laundry pickup cost?",
      },
      {
        answer:
          "Royal Wash Supreme is $399/mo and built for a family of 3 to 4. It includes weekly pickup, wash, fold, and delivery with bedding included. You can pause or skip for a credit, but there is no rollover and no unlimited loads.",
        question: "What is included in Royal Wash Supreme?",
      },
      {
        answer:
          "Yes. Choose Royal Wash + Bedding for a one-time order, or Royal Wash Supreme for weekly bedding care. Extra comforters are +$25 each and extra loads or bags are +$50.",
        question: "Can I include bedding with my laundry pickup?",
      },
      {
        answer:
          "Laundry-only bookings are paid in full today at checkout. If you bundle laundry with lawn care, window washing, or pressure washing, the checkout step shows the payment choices for that combination.",
        question: "How does payment work for laundry?",
      },
      {
        answer:
          "Supreme members can pause or skip a week for a billing credit. Credits do not roll over, and the plan does not include unlimited loads.",
        question: "Can I pause or skip a Royal Wash Supreme week?",
      },
    ],
    finalCta: "Get my laundry pickup window",
    finalCtaBody:
      "Start a Royal Wash order, choose your pickup time, and tell us whether bedding is coming with the load.",
    headline: "Laundry Pickup, Wash and Fold, and Delivery",
    heroAlt: "CastleCare laundry pickup van ready for wash and fold pickup",
    intro:
      "Laundry should not own your evening. Royal Wash gives you pickup, wash, fold, and delivery in one guided booking flow. Choose Royal Wash at $75 per order, add bedding for $125 per order, or make weekly laundry care simple with Royal Wash Supreme at $399/mo.",
    localProof: [
      "Royal Wash $75 per order",
      "Royal Wash + Bedding $125 per order",
      "Weekly Supreme $399/mo",
    ],
    pricingNote:
      "Laundry-only orders are paid in full today. Extra load or bag is +$50. Extra comforter is +$25.",
    pricingTiers: [
      {
        description:
          "One-time pickup, wash, and fold for standard weekly laundry. Extra load or bag +$50.",
        name: "Royal Wash",
        price: "$75 per order",
        priceValue: 75,
      },
      {
        description:
          "One-time wash and fold with bedding included. Extra comforter +$25, extra load or bag +$50.",
        name: "Royal Wash + Bedding",
        price: "$125 per order",
        priceValue: 125,
      },
      {
        description:
          "For a family of 3 to 4. Weekly pickup, wash, fold, and delivery with bedding included. Pause or skip for a credit, no rollover, and no unlimited loads.",
        name: "Royal Wash Supreme",
        price: "$399/mo",
        priceValue: 399,
      },
    ],
    primaryKeyword: "laundry pickup and delivery",
    process: [
      {
        description:
          "Choose Royal Wash, Royal Wash + Bedding, or Royal Wash Supreme, then pick a 2-hour pickup window.",
        title: "Reserve pickup",
      },
      {
        description:
          "Tell us whether the order includes bedding, or add Supreme for weekly bedding care.",
        title: "Set the details",
      },
      {
        description:
          "Pay online for laundry-only orders, then get updates as pickup and delivery move forward.",
        title: "Track the handoff",
      },
    ],
    proofLine:
      "Best for busy renters, homeowners, parents, and anyone who wants the laundry pile gone without calling around.",
    quoteDetails: [
      "Doorstep pickup and delivery",
      "Royal Wash $75 per order for one-time wash and fold",
      "Royal Wash + Bedding $125 per order with extra comforter +$25",
      "Royal Wash Supreme $399/mo for a family of 3 to 4",
      "Pause or skip credit, no rollover, no unlimited loads",
    ],
    secondaryKeyword: "wash and fold laundry service",
    serviceArea: "Laundry pickup and delivery in Arkansas",
  },
  lawncare: {
    aiAnswer:
      "CastleCare offers lawn care booking in Arkansas for mowing, edging, trimming, cleanup, and recurring yard maintenance. Customers choose lawn care, enter the property address, select grass height, reserve a 2-hour appointment window, and either pay in full today or place a $75 deposit for larger jobs.",
    bookingPrefill:
      "The booking flow opens with Groundskeeper Lawncare selected, then asks for address, preferred window, grass height, photos, and product choice.",
    cityExpansionNote:
      "Groundskeeper Lawncare launches in Arkansas and is structured so new service areas can be added as provider coverage expands.",
    faq: [
      {
        answer:
          "A standard lawn care booking can include mowing, edging, trimming, walkway blow-off, cleanup, and post-service photo updates.",
        question: "What is included in CastleCare lawn care?",
      },
      {
        answer:
          "The booking flow asks whether grass is low, medium, or tall. Tall grass can change the quote because it usually takes more time and cleanup.",
        question: "Do you handle tall grass?",
      },
      {
        answer:
          "CastleCare supports one-time lawn care and recurring care options. Recurring plans are shown during booking when the selected product qualifies.",
        question: "Can I book recurring lawn maintenance?",
      },
      {
        answer:
          "Lawn care reservations use a $75 deposit or Pay in full today. Small $75 entry bookings are paid in full today; larger one-time jobs let you choose Pay in full today or a $75 deposit with the remaining balance invoiced after service.",
        question: "How much is due today for lawn care?",
      },
    ],
    finalCta: "Get my lawn care quote",
    finalCtaBody:
      "Start with your address and grass height. CastleCare will guide the quote before checkout.",
    headline: "Fast and Affordable Lawn Care",
    heroAlt: "CastleCare lawn care crew mowing and edging an Arkansas yard",
    intro:
      "Groundskeeper Lawncare is built for yards that need reliable mowing, clean edges, and a booking flow that does not make you chase a quote by phone.",
    localProof: [
      "2-hour service windows",
      "$75 deposit or Pay in full today",
      "Recurring care options",
    ],
    primaryKeyword: "lawn care in Arkansas",
    process: [
      {
        description:
          "Enter your service address and choose a 2-hour appointment window between morning and evening availability.",
        title: "Pick the window",
      },
      {
        description:
          "Tell us the grass height and add photos if the yard needs quote review.",
        title: "Describe the yard",
      },
      {
        description:
          "Reserve with Pay in full today or a $75 deposit, then get the remaining balance invoiced after service completion.",
        title: "Reserve the job",
      },
    ],
    proofLine:
      "Best for standard lots, larger yards, renters moving out, and homeowners who want repeatable lawn care without quote-chasing.",
    quoteDetails: [
      "Mowing matched to yard condition",
      "Edging and trimming around beds and fences",
      "Walkway and driveway blow-off",
      "Photo updates after service",
    ],
    secondaryKeyword: "affordable lawn mowing",
    serviceArea: "Lawn mowing and yard cleanup in Arkansas",
  },
  "pressure-washing": {
    aiAnswer:
      "CastleCare offers driveway pressure washing and low-pressure house soft washing across Central Arkansas. Customers draw their driveway on an aerial view or pick a size, see a fixed price update live, add at least one photo, and reserve a 2-hour window with a $75 deposit today. Driveway prices start at $149, house soft wash starts at $249, Full Castle Exterior bundles start at $349, and the member seasonal tier is $379.",
    bookingPrefill:
      "The booking flow opens with Pressure Washing selected, then asks for contact details and shows the driveway drawing tool, house size, add-ons, and a live price.",
    cityExpansionNote:
      "Pressure washing serves Little Rock, North Little Rock, Conway, Searcy, Cabot, Bryant, Maumelle, and nearby Central Arkansas towns, and grows as trained crews are added.",
    coverageLine:
      "Serving Little Rock, North Little Rock, Conway, Searcy, Cabot, Bryant, Maumelle, and nearby Central Arkansas towns.",
    faq: [
      {
        answer:
          "Driveway pressure washing starts at $149 for Small, $199 for Standard, and $279 for Large. Over 1,000 sq ft is a custom quote at $0.30 per sq ft, confirmed from photos. House soft wash starts at $249, Full Castle Exterior bundles start at $349, and the member seasonal tier is $379.",
        question: "How much does pressure washing cost?",
      },
      {
        answer:
          "We clean driveways made of concrete, asphalt, or pavers. We do not clean loose-stone driveways or roofs. House soft wash uses low pressure on siding, trim, soffits, fascia, and foundation.",
        question: "What surfaces do you pressure wash?",
      },
      {
        answer:
          "Yes. Every pressure washing booking needs at least one photo of the areas to wash. We use photos to confirm size, surface, and staining before the final invoice.",
        question: "Do I need to upload photos?",
      },
      {
        answer:
          "You can pay in full today or pay a $75 deposit today and have the remaining balance invoiced after completion. Custom quotes are deposit only until we confirm the price from your photos. A provisional $50 heavy stain treatment is removed before the final invoice if photos show light staining.",
        question: "How does the $75 deposit work?",
      },
      {
        answer:
          "Oil, rust, and red clay stains often lighten. Some may not fully disappear. We confirm stain treatment from your photos and remove the provisional $50 heavy stain fee if photos show light staining.",
        question: "Will oil and rust stains come out?",
      },
      {
        answer:
          "Yes. We need a working outdoor spigot. If you do not have one, send us a help request at /help and we will work it out.",
        question: "Do you need water at my home?",
      },
    ],
    finalCta: "See my pressure washing price",
    finalCtaBody:
      "Draw your driveway or pick a size, add the house if you like, and see your price right away.",
    headline: "Driveway Pressure Washing and House Soft Wash",
    heroAlt: "CastleCare service van ready for an exterior cleaning visit",
    intro:
      "Pick the driveway, the house, or both. See a fixed price by size right in the booking form, upload a photo, and reserve with a $75 deposit today. Book both and save with the Full Castle Exterior package.",
    localProof: [
      "Fixed prices by size",
      "$75 deposit today",
      "Photos confirm final price",
    ],
    pricingNote:
      "Every pressure washing visit reserves with a $75 deposit today. Larger fixed-price jobs can also pay in full today. Custom quotes are confirmed from your photos before the balance is invoiced.",
    pricingTiers: [
      {
        description:
          "Driveway Small $149, Standard $199, Large $279. Over 1,000 sq ft is a custom quote at $0.30 per sq ft.",
        name: "Curb Reset driveway",
        price: "From $149",
        priceValue: 149,
      },
      {
        description:
          "1-story from $249, 2-story from $329, and 3+ stories or over 3,000 sq ft quoted from photos.",
        name: "House Refresh soft wash",
        price: "From $249",
        priceValue: 249,
      },
      {
        description:
          "Book driveway and house together and save up to 15% compared with separate visits.",
        name: "Full Castle Exterior bundle",
        price: "From $349",
        priceValue: 349,
      },
      {
        description:
          "Seasonal exterior care plan for CastleCare members. Ask our team about joining.",
        name: "Member seasonal tier",
        price: "$379",
        priceValue: 379,
      },
    ],
    primaryKeyword: "pressure washing in Central Arkansas",
    process: [
      {
        description:
          "Draw your driveway on the aerial view or tap a size. Add your house size and stories.",
        title: "Size the job",
      },
      {
        description:
          "See your price, package savings, and add-ons update live as you answer. Add at least one photo for review.",
        title: "See your price",
      },
      {
        description:
          "Confirm prep and reserve your window with a $75 deposit today or pay in full today.",
        title: "Reserve the visit",
      },
    ],
    proofLine:
      "Best for curb appeal, pre-listing cleanup, and seasonal exterior refreshes across Central Arkansas.",
    quoteDetails: [
      "Driveway, walkway, and porch washing on concrete, asphalt, or pavers",
      "Low-pressure house soft wash for siding, trim, soffits, fascia, and foundation",
      "At least one intake photo required for every booking",
      "Back patio and gutter brightening add-ons",
      "Provisional $50 heavy stain treatment, removed if photos show light staining",
    ],
    secondaryKeyword: "house soft washing",
    serviceArea: "Driveway and house washing in Central Arkansas",
  },
  "window-washing": {
    aiAnswer:
      "CastleCare provides window washing in Arkansas for exterior panes, inside-and-out glass, screens, and recurring window care. Customers choose window washing, enter stories and rough pane count, optionally add photos, and reserve a 2-hour appointment window with a $75 deposit or by paying in full today.",
    bookingPrefill:
      "The booking flow opens with Royal Pane selected, then asks for stories, pane estimate, screen cleaning, photos, and checkout preference.",
    cityExpansionNote:
      "Royal Pane starts with Arkansas coverage and can expand as trained glass-care capacity is added in new cities.",
    faq: [
      {
        answer:
          "Royal Pane can support exterior-only or inside-and-out window washing. You choose the scope during booking before the quote is finalized.",
        question: "Do you clean inside and outside windows?",
      },
      {
        answer:
          "Yes. The window washing flow asks for 1, 2, or 3 stories so the job can be reviewed with the right access and safety expectations.",
        question: "Can CastleCare handle multi-story windows?",
      },
      {
        answer:
          "You can add screen cleaning during booking. If you do, the flow asks for a screen count so the estimate is more accurate.",
        question: "Do you wash window screens?",
      },
      {
        answer:
          "Window washing reservations use a $75 deposit or Pay in full today. Larger jobs let you choose Pay in full today or a $75 deposit today with the remaining balance invoiced after completion. Returning customers may also see a cash later option.",
        question: "How does window washing checkout work?",
      },
    ],
    finalCta: "Get my window washing quote",
    finalCtaBody:
      "Tell us the pane count, stories, and whether screens need attention. CastleCare will guide the quote from there.",
    headline: "Window Washing for Clear, Bright Rooms",
    heroAlt: "CastleCare technician washing bright residential windows",
    intro:
      "Royal Pane gives you clear glass without the back-and-forth. Choose exterior-only or inside-and-out service, add screens if needed, and reserve a window that fits your day.",
    localProof: [
      "Exterior or inside-and-out",
      "Pane and story estimate",
      "$75 deposit or Pay in full today",
    ],
    primaryKeyword: "window washing in Arkansas",
    process: [
      {
        description:
          "Choose Royal Pane and reserve a 2-hour appointment window that works for your home.",
        title: "Choose a time",
      },
      {
        description:
          "Add stories, rough pane count, screen count, and photos when a visual quote check would help.",
        title: "Count the glass",
      },
      {
        description:
          "Reserve with Pay in full today or a $75 deposit and pick the payment path that fits the job.",
        title: "Confirm checkout",
      },
    ],
    proofLine:
      "Best for brighter rooms, pre-listing cleanup, seasonal refreshes, and recurring glass care.",
    quoteDetails: [
      "Exterior-only or inside-and-out washing",
      "Story and pane-count quote review",
      "Screen cleaning add-on",
      "Photo-assisted estimate support",
    ],
    secondaryKeyword: "residential window cleaning",
    serviceArea: "Residential window washing in Arkansas",
  },
};

export const comboSubscriptions: {
  description: string;
  discountLabel: string;
  frequency: string;
  id: string;
  name: string;
  requiredServices: ServiceId[];
}[] = [
  {
    description: "2 Lawn Care visits plus 2 wash and fold pickups each month.",
    discountLabel: "From $249/month",
    frequency: "Monthly billing",
    id: "bi_weekly_royal_duo",
    name: "Bi-Weekly Royal Duo",
    requiredServices: ["lawncare", "laundry"],
  },
  {
    description:
      "4 wash and fold pickups plus 1 exterior Window Washing visit each month.",
    discountLabel: "$449/month",
    frequency: "Monthly billing",
    id: "royal_linen_panes_duo",
    name: "Royal Linen & Panes Duo",
    requiredServices: ["laundry", "window-washing"],
  },
  {
    description:
      "1 Lawn Care visit plus 1 exterior Window Washing visit each month.",
    discountLabel: "From $179/month",
    frequency: "Monthly billing",
    id: "monthly_castle_care",
    name: "Monthly CastleCare",
    requiredServices: ["lawncare", "window-washing"],
  },
  {
    description: "Bi-weekly mow, wash and fold, and 1 monthly window washing.",
    discountLabel: "From $339/month",
    frequency: "Monthly billing",
    id: "crown_estate_trio",
    name: "Crown Estate Trio",
    requiredServices: ["lawncare", "laundry", "window-washing"],
  },
  {
    description:
      "Crown Estate Trio plus inside-and-out windows and bedding on laundry visits.",
    discountLabel: "From $429/month",
    frequency: "Monthly billing",
    id: "crown_estate_trio_deluxe",
    name: "Crown Estate Trio Deluxe",
    requiredServices: ["lawncare", "laundry", "window-washing"],
  },
];

export const serviceQuestionIcons = {
  bedding: Home,
  grass: Ruler,
  pressureWashing: Droplets,
  windows: Grid2x2,
} as const;

export const getService = (serviceId: string) =>
  serviceCatalog.find((service) => service.id === serviceId);

const priceUnitLabels: Partial<Record<PriceUnit, string>> = {
  order: "per order",
};

/**
 * Returns the unit text with its leading separator (a space for word labels,
 * a slash otherwise) so concatenation and rendered DOM text keep spacing.
 */
export const getPriceUnitSuffix = (
  service: Pick<ServiceCatalogItem, "priceUnit">
) => {
  const label = priceUnitLabels[service.priceUnit];

  return label ? ` ${label}` : `/${service.priceUnit}`;
};

export const getStartingPriceLabel = (
  service: Pick<ServiceCatalogItem, "priceUnit" | "startingPrice">
) => `$${service.startingPrice}${getPriceUnitSuffix(service)}`;
