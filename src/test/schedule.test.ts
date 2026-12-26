import { describe, expect, it } from "vitest";

import { dailyKind } from "@/lib/daily";
import { choiceFrom, dateProblem, freeDates, isoToIst, istToIso, publishStatus, resolvePublishAt } from "@/lib/schedule";
import { titleFromFile, videoFileProblem } from "@/lib/videos";

describe("publishing schedule", () => {
  const now = new Date("2027-01-05T00:30:00Z"); // 6:00 am in India

  it("treats the entered date and time as India Standard Time", () => {
    expect(istToIso("2027-01-05", "06:00")).toBe("2027-01-05T00:30:00.000Z");
    expect(istToIso("2027-01-05", "00:15")).toBe("2027-01-04T18:45:00.000Z");
    expect(isoToIst("2027-01-04T18:45:00.000Z")).toEqual({ date: "2027-01-05", time: "00:15" });
  });

  it("is a draft with no time, scheduled before its time and published from its time on", () => {
    expect(publishStatus(null, now)).toBe("draft");
    expect(publishStatus("2027-01-05T00:30:01Z", now)).toBe("scheduled");
    expect(publishStatus("2027-01-05T00:30:00Z", now)).toBe("published");
    expect(publishStatus("2026-12-24T07:19:30Z", now)).toBe("published");
  });

  it("gives each picture its own day, skipping days that already have one", () => {
    const taken = new Set(["2027-01-02", "2027-01-03"]);
    expect(freeDates("2027-01-01", 3, taken)).toEqual(["2027-01-01", "2027-01-04", "2027-01-05"]);
  });

  it("keeps the original time of something already published", () => {
    const published = "2026-12-24T07:19:30.000Z";
    expect(resolvePublishAt(choiceFrom(published, "2027-01-01", now), published, now)).toBe(published);
    expect(resolvePublishAt({ mode: "draft", date: "2027-01-09", time: "06:00" }, published, now)).toBeNull();
    expect(resolvePublishAt({ mode: "schedule", date: "2027-01-09", time: "18:30" }, published, now)).toBe("2027-01-09T13:00:00.000Z");
    expect(resolvePublishAt({ mode: "now", date: "", time: "" }, null, now)).toBe(now.toISOString());
  });

  it("allows only one Daily Quote per date", () => {
    const photos = new Set(["2027-01-01"]);
    const texts = new Set(["2027-01-02"]);
    expect(dateProblem("2027-01-01", photos, texts)).toMatch(/photo quote already/);
    expect(dateProblem("2027-01-02", photos, texts)).toMatch(/text quote is already/);
    expect(dateProblem("2027-01-03", photos, texts)).toBeNull();
    expect(dateProblem("", photos, texts)).toMatch(/choose a date/);
  });

  it("shows the day's photo quote instead of the rotating text quote, never both", () => {
    expect(dailyKind(false, true)).toBe("photo");
    expect(dailyKind(false, false)).toBe("text");
    expect(dailyKind(true, true)).toBe("text");
  });
});

describe("video uploads", () => {
  it("accepts MP4 and WebM only", () => {
    expect(videoFileProblem({ type: "video/mp4", name: "a.mp4", size: 1000 })).toBeNull();
    expect(videoFileProblem({ type: "video/webm", name: "a.webm", size: 1000 })).toBeNull();
    expect(videoFileProblem({ type: "", name: "from-phone.MP4", size: 1000 })).toBeNull();
    expect(videoFileProblem({ type: "video/quicktime", name: "a.mov", size: 1000 })).toMatch(/MP4 or WebM/);
    expect(videoFileProblem({ type: "image/png", name: "a.mp4", size: 1000 })).toMatch(/MP4 or WebM/);
  });

  it("refuses videos over 500 MB", () => {
    expect(videoFileProblem({ type: "video/mp4", name: "a.mp4", size: 500 * 1024 * 1024 + 1 })).toMatch(/500 MB/);
  });

  it("makes a title from the file name", () => {
    expect(titleFromFile("guru-purnima_2026.mp4")).toBe("guru purnima 2026");
  });
});
