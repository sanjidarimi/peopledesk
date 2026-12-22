import { describe, expect, it } from "vitest";
import { buildCsvContent, escapeCsvCell } from "@/lib/csv";

describe("escapeCsvCell", () => {
  it("handles null, undefined, and plain strings", () => {
    expect(escapeCsvCell(null)).toBe("");
    expect(escapeCsvCell(undefined)).toBe("");
    expect(escapeCsvCell("Alice")).toBe("Alice");
    expect(escapeCsvCell(42)).toBe("42");
  });

  it("quotes cells containing commas, quotes, or newlines", () => {
    expect(escapeCsvCell("Doe, Jane")).toBe('"Doe, Jane"');
    expect(escapeCsvCell('Said "hi"')).toBe('"Said ""hi"""');
    expect(escapeCsvCell("Line 1\nLine 2")).toBe('"Line 1\nLine 2"');
  });

  it("neutralizes spreadsheet formula-injection prefixes", () => {
    expect(escapeCsvCell("=SUM(A1:A2)")).toBe("'=SUM(A1:A2)");
    expect(escapeCsvCell("+1+2")).toBe("'+1+2");
    expect(escapeCsvCell("-5")).toBe("'-5");
    expect(escapeCsvCell("@cmd")).toBe("'@cmd");
  });
});

describe("buildCsvContent", () => {
  it("joins headers and rows with CRLF", () => {
    const csv = buildCsvContent(["Name", "Note"], [["Alice", "OK, ready"]]);
    expect(csv).toBe('Name,Note\r\nAlice,"OK, ready"');
  });
});
