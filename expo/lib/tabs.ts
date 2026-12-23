// The app's three places, shared by the phone tab bar and the browser one.
export const TABS = [
  { name: "index", title: "Garage", sf: { default: "car", selected: "car.fill" }, md: "directions_car" },
  { name: "diagnose", title: "Diagnose", sf: { default: "stethoscope", selected: "stethoscope" }, md: "troubleshoot" },
  { name: "wash", title: "Wash", sf: { default: "drop", selected: "drop.fill" }, md: "local_car_wash" },
] as const;

export const accent = "#69a4ff";
export const accentTint = "#1d2c47";
