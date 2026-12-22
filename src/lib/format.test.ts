import { describe, expect, it } from "vitest";
import { formatCurrency, formatDate, getInitials } from "@/lib/format";

describe("formatCurrency", () => {
  it("formats BDT by default", () => {
    expect(formatCurrency(50000)).toBe("BDT 50,000");
    expect(formatCurrency(12345.6)).toBe("BDT 12,346");
  });

  it("handles null, undefined, and NaN gracefully", () => {
    expect(formatCurrency(null)).toBe("BDT 0");
    expect(formatCurrency(undefined)).toBe("BDT 0");
    expect(formatCurrency(Number.NaN)).toBe("BDT 0");
  });

  it("formats other ISO currencies using Intl", () => {
    expect(formatCurrency(2500, "USD")).toBe("$2,500");
  });
});

describe("formatDate", () => {
  it("formats valid ISO date strings", () => {
    expect(formatDate("2025-03-15")).toBe("Mar 15, 2025");
  });

  it("returns em-dash for empty or invalid values", () => {
    expect(formatDate(null)).toBe("—");
    expect(formatDate("")).toBe("—");
    expect(formatDate("invalid-date")).toBe("—");
  });
});

describe("getInitials", () => {
  it("returns up to two uppercase initials", () => {
    expect(getInitials("Jane Doe")).toBe("JD");
    expect(getInitials("Sanjida Akter Rimi")).toBe("SA");
    expect(getInitials("alice")).toBe("A");
  });

  it("returns ? for missing or whitespace names", () => {
    expect(getInitials(null)).toBe("?");
    expect(getInitials("   ")).toBe("?");
  });
});
