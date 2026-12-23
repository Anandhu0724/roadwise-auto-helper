import { describe, expect, test } from "bun:test";

import { washDuration } from "./format";
import { openSlots } from "./slots";

describe("wash time slots", () => {
  test("every day offers slots from 10 AM to 4 PM only", () => {
    const now = new Date(2026, 11, 23, 7);
    // Thursday through the following Wednesday: all seven weekdays.
    for (let d = 24; d <= 30; d++) {
      expect(openSlots(`2026-12-${d}`, now)).toEqual(["10 AM to 12", "12 to 2 PM", "2 to 4 PM"]);
    }
  });

  test("today drops slots that have already started", () => {
    expect(openSlots("2026-12-23", new Date(2026, 11, 23, 12, 30))).toEqual(["2 to 4 PM"]);
    expect(openSlots("2026-12-23", new Date(2026, 11, 23, 15))).toEqual([]);
  });
});

describe("wash durations", () => {
  test("show the owner's ranges", () => {
    expect(washDuration(30, 45)).toBe("30–45 min");
    expect(washDuration(120, 240)).toBe("2–4 hr");
    expect(washDuration(210, 360)).toBe("3.5–6 hr");
  });
});
