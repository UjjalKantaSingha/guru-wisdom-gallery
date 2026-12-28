import { describe, expect, it } from "vitest";

import { formatQuoteDate, photoQuoteDates, photoQuoteFileProblem, photoQuoteIn } from "@/lib/photo-quotes";
import { dateProblem } from "@/lib/schedule";

describe("photo quote uploads", () => {
  it("accepts JPG, JPEG, PNG and WEBP images", () => {
    expect(photoQuoteFileProblem({ type: "image/jpeg", name: "a.jpg", size: 1000 })).toBeNull();
    expect(photoQuoteFileProblem({ type: "image/jpeg", name: "a.JPEG", size: 1000 })).toBeNull();
    expect(photoQuoteFileProblem({ type: "image/png", name: "a.png", size: 1000 })).toBeNull();
    expect(photoQuoteFileProblem({ type: "image/webp", name: "a.webp", size: 1000 })).toBeNull();
    expect(photoQuoteFileProblem({ type: "", name: "from-phone.jpeg", size: 1000 })).toBeNull();
  });

  it("refuses other kinds of file", () => {
    expect(photoQuoteFileProblem({ type: "image/gif", name: "a.gif", size: 1000 })).toMatch(/JPG/);
    expect(photoQuoteFileProblem({ type: "application/pdf", name: "a.pdf", size: 1000 })).toMatch(/JPG/);
    expect(photoQuoteFileProblem({ type: "image/svg+xml", name: "a.png", size: 1000 })).toMatch(/JPG/);
    expect(photoQuoteFileProblem({ type: "", name: "noextension", size: 1000 })).toMatch(/JPG/);
  });

  it("refuses images over 15 MB", () => {
    expect(photoQuoteFileProblem({ type: "image/png", name: "a.png", size: 15 * 1024 * 1024 + 1 })).toMatch(/15 MB/);
  });

  it("shows the date in a readable form", () => {
    expect(formatQuoteDate("2026-12-24", "en")).toBe("24 Dec 2026");
  });
});

describe("photo quote languages", () => {
  const rows = [
    { id: "a", language: "en", quote_date: "2027-01-10" },
    { id: "b", language: "hi", quote_date: "2027-01-10" },
  ];

  it("allows one photo quote per date in each language", () => {
    const none = new Set<string>();
    expect(dateProblem("2027-01-10", photoQuoteDates(rows, "hi"), none)).toMatch(/already uses this date/);
    expect(dateProblem("2027-01-10", photoQuoteDates(rows, "bn"), none)).toBeNull();
    expect(dateProblem("2027-01-10", photoQuoteDates(rows, "hi", "b"), none)).toBeNull();
  });

  it("never shows a photo quote from another language", () => {
    expect(photoQuoteIn(rows, "hi")?.id).toBe("b");
    expect(photoQuoteIn(rows, "bn")).toBeNull();
  });
});
