// The modes a traveller can ask for, in the order the UI shows them.
export const TRANSPORT_MODES = [
  { id: "flight", label: "Flight" },
  { id: "train", label: "Train" },
  { id: "rail-cab", label: "Train + cab" },
  { id: "bus", label: "Bus" },
  { id: "cab", label: "Cab" },
  { id: "self-drive", label: "Self-drive" },
  { id: "ferry", label: "Ferry" },
];

export const MODE_LABELS = Object.fromEntries(
  TRANSPORT_MODES.map((mode) => [mode.id, mode.label]),
);

export const toggleMode = (modes = [], mode) =>
  modes.includes(mode)
    ? modes.filter((entry) => entry !== mode)
    : [...modes, mode];
