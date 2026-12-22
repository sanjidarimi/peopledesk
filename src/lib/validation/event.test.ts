import { describe, expect, it } from "vitest";
import { eventFormSchema } from "@/lib/validation/event";

const SAMPLE_UUID = "550e8400-e29b-41d4-a716-446655440000";

describe("eventFormSchema", () => {
  it("accepts broadcast event with no recipients when send_to_all is true", () => {
    const result = eventFormSchema.safeParse({
      title: "Town Hall",
      description: "Quarterly company update",
      event_date: "2026-06-01T10:00",
      send_to_all: true,
      recipients: [],
    });
    expect(result.success).toBe(true);
  });

  it("accepts targeted event with at least one valid recipient", () => {
    const result = eventFormSchema.safeParse({
      title: "Engineering Sync",
      send_to_all: false,
      recipients: [SAMPLE_UUID],
    });
    expect(result.success).toBe(true);
  });

  it("rejects empty or whitespace-only title", () => {
    expect(
      eventFormSchema.safeParse({
        title: "   ",
        send_to_all: true,
        recipients: [],
      }).success,
    ).toBe(false);
  });

  it("rejects targeted event with zero recipients", () => {
    const result = eventFormSchema.safeParse({
      title: "Private Meeting",
      send_to_all: false,
      recipients: [],
    });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0]?.path).toContain("recipients");
    }
  });

  it("rejects invalid recipient UUIDs", () => {
    const result = eventFormSchema.safeParse({
      title: "Targeted Notice",
      send_to_all: false,
      recipients: ["not-a-uuid"],
    });
    expect(result.success).toBe(false);
  });
});
