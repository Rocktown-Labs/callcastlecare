import { z } from "zod";

/**
 * Service-area content for the marketing pages. CastleCare launches in
 * Arkansas and takes bookings online nationwide; visitors from other states
 * see their own state and cities, with honest copy that keeps booking open.
 */

export const LIVE_STATE_CODES = new Set(["AR"]);
export const DEFAULT_STATE_CODE = "AR";

interface StateInfo {
  cities: readonly string[];
  name: string;
}

export const stateServiceAreas = {
  AK: {
    cities: [
      "Anchorage",
      "Fairbanks",
      "Juneau",
      "Wasilla",
      "Sitka",
      "Ketchikan",
      "Kenai",
      "Palmer",
    ],
    name: "Alaska",
  },
  AL: {
    cities: [
      "Birmingham",
      "Huntsville",
      "Montgomery",
      "Mobile",
      "Tuscaloosa",
      "Hoover",
      "Auburn",
      "Dothan",
      "Madison",
      "Decatur",
    ],
    name: "Alabama",
  },
  AR: {
    cities: [
      "Little Rock",
      "North Little Rock",
      "Conway",
      "Searcy",
      "Bentonville",
      "Fayetteville",
      "Jonesboro",
      "Fort Smith",
      "Hot Springs",
      "Pine Bluff",
      "Texarkana",
      "Cabot",
      "Bryant",
      "Maumelle",
    ],
    name: "Arkansas",
  },
  AZ: {
    cities: [
      "Phoenix",
      "Tucson",
      "Mesa",
      "Chandler",
      "Scottsdale",
      "Gilbert",
      "Glendale",
      "Tempe",
      "Peoria",
      "Flagstaff",
    ],
    name: "Arizona",
  },
  CA: {
    cities: [
      "Los Angeles",
      "San Diego",
      "San Jose",
      "San Francisco",
      "Sacramento",
      "Fresno",
      "Long Beach",
      "Oakland",
      "Bakersfield",
      "Anaheim",
      "Irvine",
      "Riverside",
    ],
    name: "California",
  },
  CO: {
    cities: [
      "Denver",
      "Colorado Springs",
      "Aurora",
      "Fort Collins",
      "Lakewood",
      "Boulder",
      "Thornton",
      "Arvada",
      "Westminster",
      "Pueblo",
    ],
    name: "Colorado",
  },
  CT: {
    cities: [
      "Bridgeport",
      "New Haven",
      "Hartford",
      "Stamford",
      "Waterbury",
      "Norwalk",
      "Danbury",
      "New Britain",
    ],
    name: "Connecticut",
  },
  DC: {
    cities: [
      "Washington",
      "Georgetown",
      "Capitol Hill",
      "Navy Yard",
      "Dupont Circle",
      "Anacostia",
    ],
    name: "Washington, D.C.",
  },
  DE: {
    cities: [
      "Wilmington",
      "Dover",
      "Newark",
      "Middletown",
      "Smyrna",
      "Milford",
      "Lewes",
      "Rehoboth Beach",
    ],
    name: "Delaware",
  },
  FL: {
    cities: [
      "Jacksonville",
      "Miami",
      "Tampa",
      "Orlando",
      "St. Petersburg",
      "Tallahassee",
      "Fort Lauderdale",
      "Cape Coral",
      "Gainesville",
      "Pensacola",
      "Sarasota",
      "Naples",
    ],
    name: "Florida",
  },
  GA: {
    cities: [
      "Atlanta",
      "Augusta",
      "Columbus",
      "Macon",
      "Savannah",
      "Athens",
      "Sandy Springs",
      "Roswell",
      "Alpharetta",
      "Marietta",
    ],
    name: "Georgia",
  },
  HI: {
    cities: [
      "Honolulu",
      "Hilo",
      "Kailua",
      "Kapolei",
      "Pearl City",
      "Kahului",
      "Kihei",
      "Kaneohe",
    ],
    name: "Hawaii",
  },
  IA: {
    cities: [
      "Des Moines",
      "Cedar Rapids",
      "Davenport",
      "Sioux City",
      "Iowa City",
      "Ankeny",
      "West Des Moines",
      "Ames",
    ],
    name: "Iowa",
  },
  ID: {
    cities: [
      "Boise",
      "Meridian",
      "Nampa",
      "Idaho Falls",
      "Caldwell",
      "Pocatello",
      "Coeur d'Alene",
      "Twin Falls",
    ],
    name: "Idaho",
  },
  IL: {
    cities: [
      "Chicago",
      "Aurora",
      "Naperville",
      "Joliet",
      "Rockford",
      "Springfield",
      "Elgin",
      "Peoria",
      "Champaign",
      "Schaumburg",
    ],
    name: "Illinois",
  },
  IN: {
    cities: [
      "Indianapolis",
      "Fort Wayne",
      "Evansville",
      "South Bend",
      "Carmel",
      "Fishers",
      "Bloomington",
      "Hammond",
      "Lafayette",
    ],
    name: "Indiana",
  },
  KS: {
    cities: [
      "Wichita",
      "Overland Park",
      "Kansas City",
      "Olathe",
      "Topeka",
      "Lawrence",
      "Shawnee",
      "Manhattan",
      "Lenexa",
    ],
    name: "Kansas",
  },
  KY: {
    cities: [
      "Louisville",
      "Lexington",
      "Bowling Green",
      "Owensboro",
      "Covington",
      "Richmond",
      "Georgetown",
      "Florence",
    ],
    name: "Kentucky",
  },
  LA: {
    cities: [
      "New Orleans",
      "Baton Rouge",
      "Shreveport",
      "Lafayette",
      "Lake Charles",
      "Kenner",
      "Bossier City",
      "Monroe",
    ],
    name: "Louisiana",
  },
  MA: {
    cities: [
      "Boston",
      "Worcester",
      "Springfield",
      "Cambridge",
      "Lowell",
      "Brockton",
      "Quincy",
      "Newton",
      "Somerville",
    ],
    name: "Massachusetts",
  },
  MD: {
    cities: [
      "Baltimore",
      "Columbia",
      "Germantown",
      "Silver Spring",
      "Frederick",
      "Rockville",
      "Gaithersburg",
      "Bethesda",
      "Annapolis",
    ],
    name: "Maryland",
  },
  ME: {
    cities: [
      "Portland",
      "Lewiston",
      "Bangor",
      "South Portland",
      "Auburn",
      "Biddeford",
      "Augusta",
      "Scarborough",
    ],
    name: "Maine",
  },
  MI: {
    cities: [
      "Detroit",
      "Grand Rapids",
      "Warren",
      "Sterling Heights",
      "Ann Arbor",
      "Lansing",
      "Dearborn",
      "Troy",
      "Kalamazoo",
    ],
    name: "Michigan",
  },
  MN: {
    cities: [
      "Minneapolis",
      "Saint Paul",
      "Rochester",
      "Duluth",
      "Bloomington",
      "Brooklyn Park",
      "Plymouth",
      "Maple Grove",
      "Woodbury",
    ],
    name: "Minnesota",
  },
  MO: {
    cities: [
      "Kansas City",
      "St. Louis",
      "Springfield",
      "Columbia",
      "Independence",
      "Lee's Summit",
      "O'Fallon",
      "St. Joseph",
      "St. Charles",
    ],
    name: "Missouri",
  },
  MS: {
    cities: [
      "Jackson",
      "Gulfport",
      "Southaven",
      "Biloxi",
      "Hattiesburg",
      "Olive Branch",
      "Tupelo",
      "Meridian",
      "Oxford",
    ],
    name: "Mississippi",
  },
  MT: {
    cities: [
      "Billings",
      "Missoula",
      "Great Falls",
      "Bozeman",
      "Butte",
      "Helena",
      "Kalispell",
      "Whitefish",
    ],
    name: "Montana",
  },
  NC: {
    cities: [
      "Charlotte",
      "Raleigh",
      "Greensboro",
      "Durham",
      "Winston-Salem",
      "Fayetteville",
      "Cary",
      "Wilmington",
      "Asheville",
      "Chapel Hill",
    ],
    name: "North Carolina",
  },
  ND: {
    cities: [
      "Fargo",
      "Bismarck",
      "Grand Forks",
      "Minot",
      "West Fargo",
      "Williston",
      "Dickinson",
      "Mandan",
    ],
    name: "North Dakota",
  },
  NE: {
    cities: [
      "Omaha",
      "Lincoln",
      "Bellevue",
      "Grand Island",
      "Kearney",
      "Fremont",
      "Hastings",
      "Norfolk",
    ],
    name: "Nebraska",
  },
  NH: {
    cities: [
      "Manchester",
      "Nashua",
      "Concord",
      "Derry",
      "Dover",
      "Rochester",
      "Salem",
      "Portsmouth",
    ],
    name: "New Hampshire",
  },
  NJ: {
    cities: [
      "Newark",
      "Jersey City",
      "Paterson",
      "Elizabeth",
      "Edison",
      "Trenton",
      "Hoboken",
      "Princeton",
      "Toms River",
    ],
    name: "New Jersey",
  },
  NM: {
    cities: [
      "Albuquerque",
      "Las Cruces",
      "Rio Rancho",
      "Santa Fe",
      "Roswell",
      "Farmington",
      "Hobbs",
      "Clovis",
    ],
    name: "New Mexico",
  },
  NV: {
    cities: [
      "Las Vegas",
      "Henderson",
      "Reno",
      "North Las Vegas",
      "Sparks",
      "Carson City",
      "Summerlin",
      "Paradise",
    ],
    name: "Nevada",
  },
  NY: {
    cities: [
      "New York City",
      "Buffalo",
      "Rochester",
      "Yonkers",
      "Syracuse",
      "Albany",
      "New Rochelle",
      "White Plains",
      "Ithaca",
    ],
    name: "New York",
  },
  OH: {
    cities: [
      "Columbus",
      "Cleveland",
      "Cincinnati",
      "Toledo",
      "Akron",
      "Dayton",
      "Dublin",
      "Westerville",
      "Mason",
    ],
    name: "Ohio",
  },
  OK: {
    cities: [
      "Oklahoma City",
      "Tulsa",
      "Norman",
      "Broken Arrow",
      "Edmond",
      "Lawton",
      "Moore",
      "Stillwater",
      "Owasso",
    ],
    name: "Oklahoma",
  },
  OR: {
    cities: [
      "Portland",
      "Salem",
      "Eugene",
      "Gresham",
      "Hillsboro",
      "Beaverton",
      "Bend",
      "Medford",
      "Lake Oswego",
    ],
    name: "Oregon",
  },
  PA: {
    cities: [
      "Philadelphia",
      "Pittsburgh",
      "Allentown",
      "Erie",
      "Reading",
      "Scranton",
      "Lancaster",
      "Harrisburg",
      "State College",
    ],
    name: "Pennsylvania",
  },
  RI: {
    cities: [
      "Providence",
      "Warwick",
      "Cranston",
      "Pawtucket",
      "East Providence",
      "Woonsocket",
      "Newport",
      "Coventry",
    ],
    name: "Rhode Island",
  },
  SC: {
    cities: [
      "Charleston",
      "Columbia",
      "North Charleston",
      "Mount Pleasant",
      "Rock Hill",
      "Greenville",
      "Summerville",
      "Spartanburg",
      "Myrtle Beach",
    ],
    name: "South Carolina",
  },
  SD: {
    cities: [
      "Sioux Falls",
      "Rapid City",
      "Aberdeen",
      "Brookings",
      "Watertown",
      "Mitchell",
      "Yankton",
      "Pierre",
    ],
    name: "South Dakota",
  },
  TN: {
    cities: [
      "Nashville",
      "Memphis",
      "Knoxville",
      "Chattanooga",
      "Clarksville",
      "Murfreesboro",
      "Franklin",
      "Johnson City",
      "Brentwood",
    ],
    name: "Tennessee",
  },
  TX: {
    cities: [
      "Houston",
      "Dallas",
      "Austin",
      "San Antonio",
      "Fort Worth",
      "El Paso",
      "Plano",
      "Arlington",
      "Frisco",
      "McKinney",
      "Texarkana",
      "Lubbock",
    ],
    name: "Texas",
  },
  UT: {
    cities: [
      "Salt Lake City",
      "West Valley City",
      "Provo",
      "West Jordan",
      "Orem",
      "Sandy",
      "Ogden",
      "St. George",
      "Lehi",
    ],
    name: "Utah",
  },
  VA: {
    cities: [
      "Virginia Beach",
      "Norfolk",
      "Chesapeake",
      "Richmond",
      "Arlington",
      "Alexandria",
      "Newport News",
      "Roanoke",
      "Charlottesville",
    ],
    name: "Virginia",
  },
  VT: {
    cities: [
      "Burlington",
      "South Burlington",
      "Rutland",
      "Essex Junction",
      "Barre",
      "Montpelier",
      "Winooski",
      "St. Albans",
    ],
    name: "Vermont",
  },
  WA: {
    cities: [
      "Seattle",
      "Spokane",
      "Tacoma",
      "Vancouver",
      "Bellevue",
      "Kent",
      "Everett",
      "Redmond",
      "Olympia",
    ],
    name: "Washington",
  },
  WI: {
    cities: [
      "Milwaukee",
      "Madison",
      "Green Bay",
      "Kenosha",
      "Racine",
      "Appleton",
      "Waukesha",
      "Eau Claire",
      "Oshkosh",
    ],
    name: "Wisconsin",
  },
  WV: {
    cities: [
      "Charleston",
      "Huntington",
      "Morgantown",
      "Parkersburg",
      "Wheeling",
      "Martinsburg",
      "Fairmont",
      "Beckley",
    ],
    name: "West Virginia",
  },
  WY: {
    cities: [
      "Cheyenne",
      "Casper",
      "Laramie",
      "Gillette",
      "Rock Springs",
      "Sheridan",
      "Jackson",
      "Cody",
    ],
    name: "Wyoming",
  },
} as const satisfies Record<string, StateInfo>;

export type StateCode = keyof typeof stateServiceAreas;

const isStateCode = (value: string): value is StateCode =>
  Object.hasOwn(stateServiceAreas, value);

export const stateCodeSchema = z
  .string()
  .trim()
  .transform((value) => value.toUpperCase())
  .refine(isStateCode, { message: "Unknown US state code." });

const stateCodesByName = new Map<string, StateCode>(
  (Object.entries(stateServiceAreas) as [StateCode, StateInfo][]).map(
    ([code, state]) => [state.name.toLowerCase(), code]
  )
);

export interface ServiceRegion {
  /** Cities to show as chips; the visitor's own city comes first when known. */
  cities: string[];
  /** True when the state came from geo headers or an override, not the default. */
  detected: boolean;
  stateCode: StateCode;
  stateName: string;
  status: "live" | "expanding";
  visitorCity: string | null;
}

export interface RegionHints {
  city?: string | null;
  country?: string | null;
  override?: string | null;
  region?: string | null;
}

const MAX_CITY_LENGTH = 60;
const CITY_PATTERN = /^[\p{L}\p{M} .'-]+$/u;

const decodeCity = (value: string | null | undefined) => {
  if (!value) {
    return null;
  }
  let decoded = value;
  try {
    decoded = decodeURIComponent(value);
  } catch {
    return null;
  }
  const trimmed = decoded.trim();
  if (
    trimmed.length === 0 ||
    trimmed.length > MAX_CITY_LENGTH ||
    !CITY_PATTERN.test(trimmed)
  ) {
    return null;
  }
  return trimmed;
};

/**
 * Accept a two-letter code ("TX") or a full state name ("Texas") so a shared
 * link like `/?state=Texas` resolves instead of being dropped.
 */
const toStateCode = (value: string | null | undefined) => {
  if (!value) {
    return null;
  }
  const parsed = stateCodeSchema.safeParse(value);
  if (parsed.success) {
    return parsed.data;
  }
  return stateCodesByName.get(value.trim().toLowerCase()) ?? null;
};

/**
 * Resolve which state's service area to show. Order: explicit override (for
 * previews and shared links), then US geo hints, then Arkansas.
 */
export const resolveServiceRegion = (hints: RegionHints): ServiceRegion => {
  const overrideCode = toStateCode(hints.override);
  const isUnitedStates = hints.country?.toUpperCase() === "US";
  const geoCode = isUnitedStates ? toStateCode(hints.region) : null;
  const stateCode = overrideCode ?? geoCode ?? DEFAULT_STATE_CODE;
  const state = stateServiceAreas[stateCode];
  const visitorCity = !overrideCode && geoCode ? decodeCity(hints.city) : null;

  const cities: string[] = [...state.cities];
  const matchIndex = visitorCity
    ? cities.findIndex(
        (city) => city.toLowerCase() === visitorCity.toLowerCase()
      )
    : -1;
  const displayCity = matchIndex === -1 ? visitorCity : cities[matchIndex];
  if (displayCity) {
    if (matchIndex !== -1) {
      cities.splice(matchIndex, 1);
    }
    cities.unshift(displayCity);
  }

  return {
    cities,
    detected: Boolean(overrideCode ?? geoCode),
    stateCode,
    stateName: state.name,
    status: LIVE_STATE_CODES.has(stateCode) ? "live" : "expanding",
    visitorCity: displayCity ?? null,
  };
};

export const defaultServiceRegion = resolveServiceRegion({});

export interface ServiceAreaCopy {
  addressStep: string;
  ctaLabel: string;
  eyebrow: string;
  heading: string;
  intro: string;
  secondaryCta: string | null;
  /** Intro line above the service cards; matches the region panel below. */
  sectionIntro: string;
}

/**
 * Copy for the region-aware services panel. Arkansas is the launch market and
 * leads everywhere. Out-of-state visitors see their own state and a bookable
 * next step instead of a coming-soon wall, with subscription plans kept open.
 */
export const getServiceAreaCopy = (region: ServiceRegion): ServiceAreaCopy => {
  const { stateName, status } = region;

  if (status === "live") {
    return {
      addressStep: `Enter your ${stateName} address and reserve a 2-hour appointment window.`,
      ctaLabel: "Check your address",
      eyebrow: `${stateName} service areas`,
      heading: `Fast home services across ${stateName}`,
      intro: `CastleCare helps ${stateName} households book lawn care, same-day wash and fold laundry pickup, window washing, and pressure washing with clear pricing, guided checkout, and 2-hour appointment windows. Exact coverage is confirmed during booking as provider availability opens city by city.`,
      secondaryCta: null,
      sectionIntro: `Transparent pricing, guided estimates, and instant booking for homes across ${stateName}.`,
    };
  }

  return {
    addressStep: `Enter your ${stateName} address to see which plans and subscription options can be booked there today.`,
    ctaLabel: "Check your address",
    eyebrow: `Arkansas launch market · ${stateName}`,
    heading: `Book home services for ${stateName} households`,
    intro: `CastleCare is live across Arkansas and expanding to ${stateName} as local pros join. ${stateName} addresses can book online today — choose lawn care, same-day wash and fold laundry pickup, window washing, or pressure washing, then see the plans, bundles, and member pricing available for your address.`,
    secondaryCta: "Request your city",
    sectionIntro: `Transparent pricing, guided estimates, and instant booking. CastleCare is live across Arkansas and welcoming ${stateName} bookings online while coverage expands.`,
  };
};
