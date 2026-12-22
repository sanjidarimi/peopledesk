import { z } from "zod";
import { priorityLevelSchema } from "@/lib/validation/project";

const optionalDate = z
  .string()
  .trim()
  .refine((value) => !value || /^\d{4}-\d{2}-\d{2}$/.test(value), {
    message: "Enter a valid date (YYYY-MM-DD)",
  })
  .optional()
  .nullable();

const optionalUuid = z
  .string()
  .trim()
  .refine(
    (value) => !value || z.string().uuid().safeParse(value).success,
    { message: "Select a valid option" },
  )
  .optional()
  .nullable();

export const taskStatusSchema = z.enum([
  "todo",
  "in_progress",
  "in_review",
  "completed",
]);

export const taskFormSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(2, "Task title must be at least 2 characters")
      .max(200, "Task title is too long"),
    description: z
      .string()
      .trim()
      .max(3000, "Description must be 3000 characters or fewer")
      .optional()
      .nullable(),
    project_id: optionalUuid,
    milestone_id: optionalUuid,
    status: taskStatusSchema.default("todo"),
    priority: priorityLevelSchema.default("medium"),
    progress: z.coerce
      .number({ invalid_type_error: "Progress must be a number" })
      .int("Progress must be a whole number")
      .min(0, "Progress cannot be less than 0")
      .max(100, "Progress cannot exceed 100")
      .default(0),
    start_date: optionalDate,
    due_date: optionalDate,
    assignee_ids: z.array(z.string().uuid("Invalid assignee ID")).default([]),
  })
  .refine(
    (data) => {
      if (!data.start_date || !data.due_date) return true;
      return data.due_date >= data.start_date;
    },
    {
      message: "Due date must be on or after the start date",
      path: ["due_date"],
    },
  );

export type TaskStatus = z.infer<typeof taskStatusSchema>;
export type TaskFormValues = z.infer<typeof taskFormSchema>;
