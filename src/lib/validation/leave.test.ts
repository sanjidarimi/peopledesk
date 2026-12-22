import { describe, expect, it } from "vitest";
import { leaveRequestSchema, leaveReviewSchema } from "@/lib/validation/leave";

const validLeave = {
  leave_type: "annual" as const,
  start_date: "2026-05-10",
  end_date: "2026-05-12",
  total_days: 3,
  reason: "Family trip",
};

describe("leaveRequestSchema", () => {
  it("accepts a valid leave request", () => {
    const result = leaveRequestSchema.safeParse(validLeave);
    expect(result.success).toBe(true);
  });

  it("accepts half-day requests and coerces string numbers", () => {
    const result = leaveRequestSchema.safeParse({
      ...validLeave,
      end_date: "2026-05-10",
      total_days: "0.5",
      reason: "",
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.total_days).toBe(0.5);
    }
  });

  it("rejects end_date earlier than start_date", () => {
    const result = leaveRequestSchema.safeParse({
      ...validLeave,
      start_date: "2026-05-15",
      end_date: "2026-05-10",
    });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0]?.path).toContain("end_date");
    }
  });

  it("rejects zero or negative total_days", () => {
    expect(leaveRequestSchema.safeParse({ ...validLeave, total_days: 0 }).success).toBe(false);
    expect(leaveRequestSchema.safeParse({ ...validLeave, total_days: -1 }).success).toBe(false);
  });

  it("rejects invalid leave_type and malformed dates", () => {
    expect(
      leaveRequestSchema.safeParse({ ...validLeave, leave_type: "sabbatical" }).success,
    ).toBe(false);
    expect(
      leaveRequestSchema.safeParse({ ...validLeave, start_date: "10-05-2026" }).success,
    ).toBe(false);
  });
});

describe("leaveReviewSchema", () => {
  it("accepts approved and rejected statuses with optional notes", () => {
    expect(leaveReviewSchema.safeParse({ status: "approved" }).success).toBe(true);
    expect(
      leaveReviewSchema.safeParse({
        status: "rejected",
        review_notes: "Sprint release conflict",
      }).success,
    ).toBe(true);
  });

  it("rejects non-review statuses", () => {
    expect(leaveReviewSchema.safeParse({ status: "pending" }).success).toBe(false);
    expect(leaveReviewSchema.safeParse({ status: "cancelled" }).success).toBe(false);
  });
});
