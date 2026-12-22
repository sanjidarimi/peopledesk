import { describe, expect, it } from "vitest";
import { taskFormSchema } from "@/lib/validation/task";
import { isTaskOverdue } from "@/lib/tasks";

const SAMPLE_UUID = "550e8400-e29b-41d4-a716-446655440000";

const validTask = {
  title: "Implement task drawer",
  description: "Build reusable sheet drawer for task inspection",
  project_id: SAMPLE_UUID,
  status: "todo" as const,
  priority: "medium" as const,
  progress: 25,
  start_date: "2026-06-01",
  due_date: "2026-06-15",
  assignee_ids: [SAMPLE_UUID],
};

describe("taskFormSchema", () => {
  it("accepts a valid project task payload", () => {
    const result = taskFormSchema.safeParse(validTask);
    expect(result.success).toBe(true);
  });

  it("accepts a standalone task with empty optional fields", () => {
    const result = taskFormSchema.safeParse({
      title: "Personal follow-up",
      description: "",
      project_id: null,
      status: "in_progress",
      priority: "low",
      progress: 0,
      start_date: "",
      due_date: "",
      assignee_ids: [],
    });
    expect(result.success).toBe(true);
  });

  it("rejects empty or too-short titles", () => {
    expect(taskFormSchema.safeParse({ ...validTask, title: "" }).success).toBe(false);
    expect(taskFormSchema.safeParse({ ...validTask, title: "A" }).success).toBe(false);
  });

  it("rejects due_date earlier than start_date", () => {
    const result = taskFormSchema.safeParse({
      ...validTask,
      start_date: "2026-06-20",
      due_date: "2026-06-10",
    });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0]?.path).toContain("due_date");
    }
  });

  it("enforces integer progress between 0 and 100 with coercion", () => {
    expect(taskFormSchema.safeParse({ ...validTask, progress: -5 }).success).toBe(false);
    expect(taskFormSchema.safeParse({ ...validTask, progress: 105 }).success).toBe(false);
    expect(taskFormSchema.safeParse({ ...validTask, progress: 50.5 }).success).toBe(false);

    const coerced = taskFormSchema.safeParse({ ...validTask, progress: "80" });
    expect(coerced.success).toBe(true);
    if (coerced.success) {
      expect(coerced.data.progress).toBe(80);
    }
  });

  it("rejects invalid UUIDs in assignee_ids", () => {
    expect(
      taskFormSchema.safeParse({
        ...validTask,
        assignee_ids: ["not-a-uuid"],
      }).success,
    ).toBe(false);
  });
});

describe("isTaskOverdue", () => {
  it("returns true for past due dates on non-completed tasks", () => {
    expect(isTaskOverdue({ due_date: "2000-01-01", status: "todo" })).toBe(true);
    expect(isTaskOverdue({ due_date: "2000-01-01", status: "in_progress" })).toBe(true);
    expect(isTaskOverdue({ due_date: "2000-01-01", status: "in_review" })).toBe(true);
  });

  it("returns false for completed tasks, future dates, or missing due dates", () => {
    expect(isTaskOverdue({ due_date: "2000-01-01", status: "completed" })).toBe(false);
    expect(isTaskOverdue({ due_date: "2099-12-31", status: "todo" })).toBe(false);
    expect(isTaskOverdue({ due_date: null, status: "todo" })).toBe(false);
  });
});
