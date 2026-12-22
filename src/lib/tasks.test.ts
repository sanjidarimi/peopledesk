import { describe, expect, it } from "vitest";
import {
  computeKanbanPosition,
  isTaskOverdue,
  KANBAN_POSITION_STEP,
} from "@/lib/tasks";

describe("computeKanbanPosition", () => {
  it("returns default step when column is empty", () => {
    expect(computeKanbanPosition(null, null)).toBe(KANBAN_POSITION_STEP);
    expect(computeKanbanPosition(undefined, undefined)).toBe(KANBAN_POSITION_STEP);
  });

  it("prepends before the first task", () => {
    expect(computeKanbanPosition(null, 1000)).toBe(0);
    expect(computeKanbanPosition(null, 2500)).toBe(1500);
  });

  it("appends after the last task", () => {
    expect(computeKanbanPosition(1000, null)).toBe(2000);
    expect(computeKanbanPosition(3500, undefined)).toBe(4500);
  });

  it("inserts at the midpoint between two tasks", () => {
    expect(computeKanbanPosition(1000, 2000)).toBe(1500);
    expect(computeKanbanPosition(1000, 1500)).toBe(1250);
  });
});

describe("isTaskOverdue", () => {
  it("returns true for past due dates on active tasks", () => {
    expect(isTaskOverdue({ due_date: "2000-01-01", status: "todo" })).toBe(true);
    expect(isTaskOverdue({ due_date: "2000-01-01", status: "in_progress" })).toBe(true);
    expect(isTaskOverdue({ due_date: "2000-01-01", status: "in_review" })).toBe(true);
  });

  it("returns false for completed, future, or null due dates", () => {
    expect(isTaskOverdue({ due_date: "2000-01-01", status: "completed" })).toBe(false);
    expect(isTaskOverdue({ due_date: "2099-12-31", status: "todo" })).toBe(false);
    expect(isTaskOverdue({ due_date: null, status: "todo" })).toBe(false);
  });
});
