// One icon per transport mode, used on cards and itinerary legs.
import { Bike, Bus, Car, Plane, Ship, TrainFront } from "lucide-react";

const ICONS = {
  flight: Plane,
  train: TrainFront,
  "rail-cab": TrainFront,
  bus: Bus,
  cab: Car,
  "self-drive": Bike,
  ferry: Ship,
};

export function TransportModeIcon({ mode, size = 15, ...rest }) {
  const Icon = ICONS[mode] ?? Car;
  return <Icon aria-hidden="true" size={size} {...rest} />;
}
