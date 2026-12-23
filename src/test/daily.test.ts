import { describe, expect, it } from "vitest";

import { istDate, pickDailyQuoteId, rotationIndex } from "@/lib/daily";

describe("daily quote", () => {
  const ids = ["a", "b", "c"];

  it("shows the quote the administrator scheduled for that date", () => {
    expect(pickDailyQuoteId("2027-01-05", { "2027-01-05": "c" }, ids)).toBe("c");
  });

  it("rotates to the next quote each day when nothing is scheduled", () => {
    const d1 = pickDailyQuoteId("2027-01-05", {}, ids);
    const d2 = pickDailyQuoteId("2027-01-06", {}, ids);
    const d4 = pickDailyQuoteId("2027-01-08", {}, ids);
    expect(d1).not.toBeNull();
    expect(d2).not.toBe(d1);
    expect(d4).toBe(d1);
  });

  it("falls back to the rotation when the scheduled quote was removed", () => {
    expect(pickDailyQuoteId("2027-01-05", { "2027-01-05": "gone" }, ids)).toBe(
      ids[rotationIndex("2027-01-05", ids.length)],
    );
  });

  it("has no quote when none are published", () => {
    expect(pickDailyQuoteId("2027-01-05", {}, [])).toBeNull();
  });

  it("changes the day at midnight Indian time", () => {
    expect(istDate(new Date("2027-01-05T18:29:00Z"))).toBe("2027-01-05");
    expect(istDate(new Date("2027-01-05T18:30:00Z"))).toBe("2027-01-06");
  });
});
