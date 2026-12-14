// The settings a new visitor starts with, before they change anything.
export const defaultProfile = {
  name: "TripPilot traveler",
  homeCity: "Bengaluru",
  homeAddress: "",
  workAddress: "",
};

export const defaultPreferences = {
  currency: "INR",
  pace: "balanced",
  defaultTravelers: 2,
  dietary: [],
  accessibility: [],
  emailUpdates: true,
  preferredTransportModes: [],
};

export const defaultAssistant = {
  name: "TripPilot",
  tone: "friendly",
  proactivity: "balanced",
  confirmBeforeSaving: true,
};

export const defaultNotificationSettings = {
  priceAlerts: { inApp: true, email: true },
  weatherAlerts: { inApp: true, email: false },
  tripReminders: { inApp: true, email: true },
  productNews: { inApp: false, email: false },
};

export const defaults = {
  profile: defaultProfile,
  preferences: defaultPreferences,
  assistant: defaultAssistant,
  notifications: defaultNotificationSettings,
};
