import { describe, expect, it } from "vitest";

import { movableFrom } from "../lib/breakdown-status";

describe("breakdown status order", () => {
  it("moves forward only", () => {
    expect(movableFrom("resolved")).toEqual(["sent", "accepted", "en_route"]);
    expect(movableFrom("en_route")).toEqual(["sent", "accepted"]);
    expect(movableFrom("accepted")).toEqual(["sent"]);
    expect(movableFrom("sent")).toEqual([]);
  });

  it("can cancel only an open request", () => {
    expect(movableFrom("cancelled")).toEqual(["sent", "accepted", "en_route"]);
  });
});
