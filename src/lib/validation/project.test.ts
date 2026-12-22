import { describe, expect, it } from "vitest";
import { projectFormSchema } from "@/lib/validation/project";
import { isProjectOverdue } from "@/lib/projects";

const validProject = {
  name: "PeopleDesk Redesign",
  code: "WEB-01",
  description: "Refresh dashboard layout and UX",
  cover_image_url: "https://example.com/cover.png",
  status: "active" as const,
  priority: "high" as const,
  start_date: "2025-02-01",
  deadline: "2025-04-30",
  progress: 40,
};

describe("projectFormSchema", () => {
  it("accepts a valid project payload", () => {
    const result = projectFormSchema.safeParse(validProject);
    expect(result.success).toBe(true);
  });

  it("rejects empty or too-short project names", () => {
    expect(projectFormSchema.safeParse({ ...validProject, name: "" }).success).toBe(false);
    expect(projectFormSchema.safeParse({ ...validProject, name: "A" }).success).toBe(false);
  });

  it("rejects deadline earlier than start_date", () => {
    const result = projectFormSchema.safeParse({
      ...validProject,
      start_date: "2025-05-01",
      deadline: "2025-04-01",
    });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0]?.path).toContain("deadline");
    }
  });

  it("allows empty optional cover URL and dates", () => {
    const result = projectFormSchema.safeParse({
      ...validProject,
      cover_image_url: "",
      start_date: "",
      deadline: "",
    });
    expect(result.success).toBe(true);
  });

  it("rejects invalid cover_image_url protocols", () => {
    expect(
      projectFormSchema.safeParse({
        ...validProject,
        cover_image_url: "javascript:alert(1)",
      }).success,
    ).toBe(false);
  });

  it("enforces progress between 0 and 100 as an integer", () => {
    expect(projectFormSchema.safeParse({ ...validProject, progress: -1 }).success).toBe(false);
    expect(projectFormSchema.safeParse({ ...validProject, progress: 101 }).success).toBe(false);
    expect(projectFormSchema.safeParse({ ...validProject, progress: 50.5 }).success).toBe(false);
    const coerced = projectFormSchema.safeParse({ ...validProject, progress: "75" });
    expect(coerced.success).toBe(true);
    if (coerced.success) {
      expect(coerced.data.progress).toBe(75);
    }
  });
});

describe("isProjectOverdue", () => {
  it("returns true for past deadline on active/planning/on_hold projects", () => {
    expect(isProjectOverdue({ deadline: "2000-01-01", status: "active" })).toBe(true);
    expect(isProjectOverdue({ deadline: "2000-01-01", status: "planning" })).toBe(true);
  });

  it("returns false for completed, cancelled, future, or missing deadlines", () => {
    expect(isProjectOverdue({ deadline: "2000-01-01", status: "completed" })).toBe(false);
    expect(isProjectOverdue({ deadline: "2000-01-01", status: "cancelled" })).toBe(false);
    expect(isProjectOverdue({ deadline: "2099-12-31", status: "active" })).toBe(false);
    expect(isProjectOverdue({ deadline: null, status: "active" })).toBe(false);
  });
});
