// Shared destinations and labels for the specialist research pages.
import { BedDouble, CloudSun, MapPin, Utensils } from "lucide-react";

export const researchTopics = [
  {
    kind: "attractions",
    label: "Explore",
    to: "/app/explore",
    prompt: "Find attractions",
    icon: MapPin,
  },
  {
    kind: "food",
    label: "Dining",
    to: "/app/dining",
    prompt: "Find local food",
    icon: Utensils,
  },
  {
    kind: "weather",
    label: "Weather",
    to: "/app/weather",
    prompt: "Check the weather",
    icon: CloudSun,
  },
  {
    kind: "stay",
    label: "Stays",
    to: "/app/stays",
    prompt: "Find accommodation",
    icon: BedDouble,
  },
];
