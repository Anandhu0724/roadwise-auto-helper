// The app's four places, shared by the phone tab bar and the browser one.
export const TABS = [
  { name: "index", title: "Garage", sf: { default: "car", selected: "car.fill" }, md: "directions_car" },
  { name: "drive", title: "Drive", sf: { default: "speedometer", selected: "speedometer" }, md: "speed" },
  { name: "diagnose", title: "Diagnose", sf: { default: "stethoscope", selected: "stethoscope" }, md: "troubleshoot" },
  { name: "wash", title: "Wash", sf: { default: "drop", selected: "drop.fill" }, md: "local_car_wash" },
] as const;

export const accent = "#ff453a";
export const accentTint = "#3a1210";
