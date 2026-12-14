// Hand-edited transport tables. Every number is an estimate, never a quote.
// Edit these by hand; nothing here is fetched, and no timetable is claimed.

export const CONFIG_VERSION = "2026-11";

// Scheduled travel exists only where this table says it does.
// airport = commercial airport, rail = rail station, bus = intercity bus stand.
export const CITY_COVERAGE = {
  ahmedabad: { airport: true, rail: true, bus: true, tier: "tier-1" },
  pune: { airport: true, rail: true, bus: true, tier: "tier-1" },
  lucknow: { airport: true, rail: true, bus: true, tier: "tier-2" },
  patna: { airport: true, rail: true, bus: true, tier: "tier-2" },
  ranchi: { airport: true, rail: true, bus: true, tier: "tier-2" },
  bhopal: { airport: true, rail: true, bus: true, tier: "tier-2" },
  indore: { airport: true, rail: true, bus: true, tier: "tier-2" },
  bhubaneswar: { airport: true, rail: true, bus: true, tier: "tier-2" },
  guwahati: { airport: true, rail: true, bus: true, tier: "tier-2" },
  chandigarh: { airport: true, rail: true, bus: true, tier: "tier-2" },
  agra: { airport: true, rail: true, bus: true, tier: "tier-2" },
  thiruvananthapuram: { airport: true, rail: true, bus: true, tier: "tier-2" },
  dehradun: { airport: true, rail: true, bus: true, tier: "tier-2" },
  srinagar: { airport: true, rail: false, bus: true, tier: "tier-2" },
  raipur: { airport: true, rail: true, bus: true, tier: "tier-2" },
  nagpur: { airport: true, rail: true, bus: true, tier: "tier-2" },
  visakhapatnam: { airport: true, rail: true, bus: true, tier: "tier-2" },
  surat: { airport: true, rail: true, bus: true, tier: "tier-2" },
  mysuru: { airport: true, rail: true, bus: true, tier: "tier-2" },
  jodhpur: { airport: true, rail: true, bus: true, tier: "tier-2" },
  jammu: { airport: true, rail: true, bus: true, tier: "tier-2" },
  vadodara: { airport: true, rail: true, bus: true, tier: "tier-2" },
  coimbatore: { airport: true, rail: true, bus: true, tier: "tier-2" },
  madurai: { airport: true, rail: true, bus: true, tier: "tier-2" },
  bengaluru: { airport: true, rail: true, bus: true, tier: "tier-1" },
  bangalore: { airport: true, rail: true, bus: true, tier: "tier-1" },
  goa: { airport: true, rail: true, bus: true, tier: "tier-2" },
  mumbai: { airport: true, rail: true, bus: true, tier: "tier-1" },
  delhi: { airport: true, rail: true, bus: true, tier: "tier-1" },
  "new delhi": { airport: true, rail: true, bus: true, tier: "tier-1" },
  chennai: { airport: true, rail: true, bus: true, tier: "tier-1" },
  hyderabad: { airport: true, rail: true, bus: true, tier: "tier-1" },
  kolkata: { airport: true, rail: true, bus: true, tier: "tier-1" },
  jaipur: { airport: true, rail: true, bus: true, tier: "tier-2" },
  kochi: { airport: true, rail: true, bus: true, tier: "tier-2" },
  udaipur: { airport: true, rail: true, bus: true, tier: "tier-2" },
  varanasi: { airport: true, rail: true, bus: true, tier: "tier-2" },
  amritsar: { airport: true, rail: true, bus: true, tier: "tier-2" },
  pondicherry: { airport: false, rail: true, bus: true, tier: "tier-2" },
  hampi: { airport: false, rail: true, bus: true, tier: "tier-3" },
  rishikesh: { airport: false, rail: true, bus: true, tier: "tier-3" },
  manali: { airport: false, rail: false, bus: true, tier: "tier-3" },
  munnar: { airport: false, rail: false, bus: true, tier: "tier-3" },
  shimla: { airport: false, rail: true, bus: true, tier: "tier-3" },
};

// Water crossings exist only on these routes. No route, no ferry option.
export const FERRY_ROUTES = [
  {
    from: "mumbai",
    to: "alibaug",
    name: "Ferry · Mumbai to Alibaug",
    durationMinutes: 55,
    pricePerTraveler: 380,
  },
  {
    from: "port blair",
    to: "havelock",
    name: "Ferry · Port Blair to Havelock",
    durationMinutes: 90,
    pricePerTraveler: 1250,
  },
];

// Fares per kilometre by class, with a floor fare. Speeds set the duration.
export const RAIL_CLASSES = [
  {
    id: "sleeper",
    label: "Sleeper",
    comfort: "basic",
    farePerKm: 0.55,
    minimumFare: 140,
    speedKmh: 52,
  },
  {
    id: "3ac",
    label: "3AC",
    comfort: "standard",
    farePerKm: 1.45,
    minimumFare: 480,
    speedKmh: 58,
  },
  {
    id: "2ac",
    label: "2AC",
    comfort: "comfortable",
    farePerKm: 2.05,
    minimumFare: 720,
    speedKmh: 62,
  },
];

export const BUS_CLASSES = [
  {
    id: "ordinary",
    label: "Ordinary bus",
    comfort: "basic",
    farePerKm: 0.95,
    minimumFare: 90,
    speedKmh: 42,
  },
  {
    id: "ac",
    label: "AC bus",
    comfort: "standard",
    farePerKm: 1.65,
    minimumFare: 190,
    speedKmh: 48,
  },
];

export const CAB = {
  label: "Cab",
  baseFare: 250,
  farePerKm: 14,
  speedKmh: 45,
};

// Self-drive is only offered under SELF_DRIVE.maxKm.
export const SELF_DRIVE = {
  label: "Self-drive car",
  fuelPerLitre: 105,
  mileageKmPerLitre: 16,
  tollPer100Km: 120,
  // Bengaluru to Goa (560 km) qualifies; Kochi to Goa (673 km) does not.
  maxKm: 600,
  speedKmh: 50,
};

// Train plus a cab for the last stretch into the destination.
export const RAIL_CAB = { lastMileKm: 12, extraMinutes: 25 };

// Local transport is priced per day by city tier.
export const LOCAL_TRANSPORT = {
  "tier-1": { auto: 300, cab: 650, metro: 150, scooter: 350 },
  "tier-2": { auto: 250, cab: 550, metro: 120, scooter: 300 },
  "tier-3": { auto: 200, cab: 450, scooter: 250 },
};
