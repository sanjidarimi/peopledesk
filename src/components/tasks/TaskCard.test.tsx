import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { TaskCard } from "@/components/tasks/TaskCard";
import type { TaskWithDetails } from "@/hooks/useTasks";

const baseTask: TaskWithDetails = {
  id: "task-1",
  project_id: "proj-1",
  milestone_id: null,
  title: "Ship analytics dashboard",
  description: "Finish charts",
  status: "in_progress",
  priority: "urgent",
  position: 1000,
  progress: 50,
  start_date: "2026-01-01",
  due_date: "2000-01-01",
  completed_at: null,
  created_by: "user-1",
  created_at: "2026-01-01T00:00:00Z",
  updated_at: "2026-01-01T00:00:00Z",
  project: { id: "proj-1", name: "PeopleDesk" },
  assignee_ids: ["e1", "e2", "e3", "e4"],
  assignees: [
    { employee_id: "e1", full_name: "Alice Rahman", role: "Dev", email: "a@x.com", profile_image_url: null },
    { employee_id: "e2", full_name: "Bob Karim", role: "Dev", email: "b@x.com", profile_image_url: null },
    { employee_id: "e3", full_name: "Cara Islam", role: "QA", email: "c@x.com", profile_image_url: null },
    { employee_id: "e4", full_name: "Dan Roy", role: "PM", email: "d@x.com", profile_image_url: null },
  ],
};

describe("TaskCard", () => {
  it("renders title, priority badge, project badge, and overdue indicator", () => {
    render(<TaskCard task={baseTask} showProjectBadge canMove />);

    expect(screen.getByText("Ship analytics dashboard")).toBeInTheDocument();
    expect(screen.getByText("Urgent")).toBeInTheDocument();
    expect(screen.getByText("PeopleDesk")).toBeInTheDocument();
    expect(screen.getByTitle("Overdue")).toBeInTheDocument();
  });

  it("caps visible assignee avatars at 3 with overflow counter", () => {
    render(<TaskCard task={baseTask} />);

    expect(screen.getByText("AR")).toBeInTheDocument();
    expect(screen.getByText("BK")).toBeInTheDocument();
    expect(screen.getByText("CI")).toBeInTheDocument();
    expect(screen.getByText("+1")).toBeInTheDocument();
  });

  it("shows read-only lock indicator when canMove is false", () => {
    render(<TaskCard task={{ ...baseTask, due_date: "2099-12-31" }} canMove={false} />);

    expect(screen.getByLabelText("Read-only task")).toBeInTheDocument();
    expect(screen.queryByTitle("Overdue")).not.toBeInTheDocument();
  });
});
