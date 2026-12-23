// A breakdown only moves forward: SOS Sent, Mechanic Accepted, En Route, Resolved. An open one can be cancelled.
const OPEN = ["sent", "accepted", "en_route"];
const ORDER = ["sent", "accepted", "en_route", "resolved"];

/** The statuses a request may be in to move to `to`. */
export function movableFrom(to: string): string[] {
  if (to === "cancelled") return OPEN;
  const rank = ORDER.indexOf(to);
  return OPEN.filter((from) => ORDER.indexOf(from) < rank);
}
