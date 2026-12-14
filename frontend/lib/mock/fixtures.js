// Provides fixtures frontend utilities.
import {
  bookingSchema,
  chatMessageSchema,
  chatThreadSchema,
  collectionSchema,
  guideSchema,
  notificationSchema,
  placeEntitySchema,
  savedPlaceSchema,
  transportOptionSchema,
  tripSchema,
  agentWatchSchema,
  watchUpdateSchema,
  userPreferencesSchema,
} from "@trippilot/shared/schemas";
const bengaluru = { city: "Bengaluru", country: "India" };
const goa = { city: "Goa", country: "India" };
const panaji = { city: "Panaji", country: "India" };
const fixtureDate = "2027-01-18T09:00:00.000Z";
export const fixturePlaces = [
  {
    id: "stay-hosteller",
    name: "The Hosteller Goa, Panaji",
    lat: 15.4991,
    lng: 73.8278,
    type: "stay",
  },
  {
    id: "stay-ginger",
    name: "Ginger Goa, Panaji",
    lat: 15.4826,
    lng: 73.8272,
    type: "stay",
  },
  {
    id: "stay-vivanta",
    name: "Vivanta Goa, Panaji",
    lat: 15.4964,
    lng: 73.8277,
    type: "stay",
  },
  {
    id: "place-fontainhas",
    name: "Fontainhas Latin Quarter",
    lat: 15.4988,
    lng: 73.8291,
    type: "attraction",
  },
  {
    id: "place-dona-paula",
    name: "Dona Paula View Point",
    lat: 15.4579,
    lng: 73.8031,
    type: "attraction",
  },
  {
    id: "place-miramar",
    name: "Miramar Beach",
    lat: 15.4709,
    lng: 73.8067,
    type: "attraction",
  },
  {
    id: "place-mangueshi",
    name: "Shri Mangueshi Temple",
    lat: 15.4406,
    lng: 73.9811,
    type: "attraction",
  },
].map((place) =>
  placeEntitySchema.parse({
    ...place,
    source: "OpenTripMap",
    fetchedAt: fixtureDate,
    confidence: "high",
    checks: ["exists", "opening hours", "reachable", "within budget"],
  }),
);
export const fixtureTransportOptions = [
  {
    id: "transport-vasco-express",
    mode: "train",
    name: "Sleeper train",
    origin: bengaluru,
    destination: goa,
    departureAt: "2027-01-17T20:00:00+05:30",
    arrivalAt: "2027-01-18T10:30:00+05:30",
    durationMinutes: 870,
    pricePerTraveler: 1050,
    currency: "INR",
    comfort: "basic",
    priceIsEstimate: true,
    departureIsEstimate: true,
    source: "Rail fare table · Sleeper",
  },
  {
    id: "transport-overnight-bus",
    mode: "bus",
    name: "AC bus",
    origin: bengaluru,
    destination: goa,
    departureAt: "2027-01-17T19:30:00+05:30",
    arrivalAt: "2027-01-18T08:00:00+05:30",
    durationMinutes: 750,
    pricePerTraveler: 1450,
    currency: "INR",
    comfort: "standard",
    priceIsEstimate: true,
    departureIsEstimate: true,
    source: "Bus fare table · AC bus",
  },
].map((option) => transportOptionSchema.parse(option));
const tripItinerary = {
  currency: "INR",
  estimatedTotal: 14100,
  days: [
    {
      date: "2027-01-18",
      items: [
        {
          id: "day1-arrive",
          title: "Arrive in Goa and check in",
          entityIds: ["stay-hosteller", "transport-vasco-express"],
          estimatedCost: 2600,
        },
        {
          id: "day1-fontainhas",
          title: "Walk the Fontainhas lanes",
          entityIds: ["place-fontainhas"],
          estimatedCost: 500,
        },
        {
          id: "day1-dinner",
          title: "Dinner around Panaji market",
          entityIds: ["place-fontainhas"],
          estimatedCost: 1500,
        },
      ],
    },
    {
      date: "2027-01-19",
      items: [
        {
          id: "day2-dona-paula",
          title: "Dona Paula waterfront",
          entityIds: ["place-dona-paula"],
          estimatedCost: 700,
        },
        {
          id: "day2-old-goa",
          title: "Old Goa heritage loop",
          entityIds: ["place-mangueshi"],
          estimatedCost: 1200,
        },
        {
          id: "day2-meals",
          title: "Local meals and snacks",
          entityIds: ["place-fontainhas"],
          estimatedCost: 1600,
        },
      ],
    },
    {
      date: "2027-01-20",
      items: [
        {
          id: "day3-miramar",
          title: "Morning at Miramar Beach",
          entityIds: ["place-miramar"],
          estimatedCost: 400,
        },
        {
          id: "day3-lunch",
          title: "Lunch in Panaji",
          entityIds: ["place-fontainhas"],
          estimatedCost: 1200,
        },
        {
          id: "day3-return",
          title: "Return journey and local transfers",
          entityIds: ["transport-vasco-express"],
          estimatedCost: 4400,
        },
      ],
    },
  ],
};
export const fixtureTrips = [
  tripSchema.parse({
    id: "trip-bengaluru-goa",
    title: "Three days in Goa",
    origin: bengaluru,
    destination: goa,
    departureDate: "2027-01-18",
    returnDate: "2027-01-21",
    travelers: 2,
    budget: 15000,
    currency: "INR",
    status: "ready",
    itinerary: tripItinerary,
    placeIds: fixturePlaces.map((place) => place.id),
    updatedAt: fixtureDate,
  }),
  tripSchema.parse({
    id: "trip-mysuru-weekend",
    title: "Mysuru weekend",
    origin: bengaluru,
    destination: { city: "Mysuru", country: "India" },
    departureDate: "2027-02-06",
    returnDate: "2027-02-08",
    travelers: 2,
    budget: 8000,
    currency: "INR",
    status: "planning",
    placeIds: ["place-mysuru-palace"],
    updatedAt: fixtureDate,
  }),
];
export const fixtureGuides = [
  guideSchema.parse({
    id: "guide-panaji",
    slug: "panaji-first-timers",
    title: "A first-timer's guide to Panaji",
    destination: panaji,
    summary: "Heritage streets, riverside walks and relaxed local food.",
  }),
  guideSchema.parse({
    id: "guide-goa-coast",
    slug: "goa-slow-coast",
    title: "A slower Goa coast",
    destination: goa,
    summary: "A simple route for beaches, old towns and unhurried days.",
  }),
];
export const fixtureSavedPlaces = [
  savedPlaceSchema.parse({
    ...fixturePlaces[3],
    savedAt: fixtureDate,
    note: "Start early before the lanes get busy.",
  }),
  savedPlaceSchema.parse({ ...fixturePlaces[4], savedAt: fixtureDate }),
  savedPlaceSchema.parse({
    id: "place-mysuru-palace",
    name: "Mysuru Palace",
    lat: 12.3052,
    lng: 76.6552,
    type: "attraction",
    savedAt: fixtureDate,
  }),
];
export const fixtureCollections = [
  collectionSchema.parse({
    id: "collection-goa",
    name: "Goa ideas",
    description: "Places for a relaxed Goa trip.",
    placeIds: ["place-fontainhas", "place-dona-paula", "place-miramar"],
    updatedAt: fixtureDate,
  }),
  collectionSchema.parse({
    id: "collection-weekends",
    name: "Easy weekends",
    description: "Short breaks from Bengaluru.",
    placeIds: ["place-mysuru-palace"],
    updatedAt: fixtureDate,
  }),
];
export const fixtureChats = [
  chatMessageSchema.parse({
    id: "chat-user-goa",
    tripId: "trip-bengaluru-goa",
    role: "user",
    content: "Plan three days in Goa under ₹15,000 for two.",
    createdAt: fixtureDate,
  }),
  chatMessageSchema.parse({
    id: "chat-assistant-goa",
    tripId: "trip-bengaluru-goa",
    role: "assistant",
    content:
      "I found a relaxed Panaji plan and kept the estimates within your budget.",
    createdAt: "2027-01-18T09:01:00.000Z",
  }),
];
export const fixtureChatThreads = fixtureTrips.map((trip) =>
  chatThreadSchema.parse({
    id: trip.id,
    tripId: trip.id,
    title: trip.title,
    updatedAt: trip.updatedAt,
  }),
);
export const fixtureBookings = [
  bookingSchema.parse({
    id: "booking-stay-goa",
    tripId: "trip-bengaluru-goa",
    type: "stay",
    title: "The Hosteller Goa · 3 nights",
    date: "2027-01-18",
    cost: 6600,
    currency: "INR",
    status: "planned",
  }),
];
export const fixtureUpdates = [
  watchUpdateSchema.parse({
    id: "update-weather",
    watchId: "watch-goa-rain",
    kind: "weather-alert",
    tripId: "trip-bengaluru-goa",
    title: "Goa rain: rain on 1 day",
    body: "Forecast rain over 2 mm on 2026-12-03 (4.8 mm).",
    createdAt: fixtureDate,
    read: false,
  }),
];
export const fixtureWatches = [
  agentWatchSchema.parse({
    id: "watch-goa-rain",
    kind: "weather-alert",
    label: "Goa rain",
    tripId: "trip-bengaluru-goa",
    schedule: "daily",
    intervalMinutes: null,
    status: "active",
    active: true,
    target: {
      type: "weather-alert",
      lat: 15.5,
      lng: 73.8,
      startDate: "2026-12-02",
      endDate: "2026-12-04",
    },
    baseline: null,
    lastCheckedAt: fixtureDate,
    nextCheckAt: null,
    lastError: null,
    createdAt: fixtureDate,
    updatedAt: fixtureDate,
  }),
];
export const fixturePreferences = userPreferencesSchema.parse({
  currency: "INR",
  pace: "balanced",
  defaultTravelers: 2,
  dietary: [],
  accessibility: [],
  emailUpdates: true,
});
export const fixtureNotifications = [
  notificationSchema.parse({
    id: "notification-trip",
    title: "Your Goa plan is ready",
    body: "Review the 3-day itinerary and indicative costs.",
    createdAt: fixtureDate,
    read: false,
    href: "/app/trips/trip-bengaluru-goa",
  }),
];
