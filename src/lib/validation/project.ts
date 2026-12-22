import { z } from "zod";

const optionalUrl = z
  .string()
  .trim()
  .refine(
    (value) => {
      if (!value) return true;
      try {
        const url = new URL(value);
        return url.protocol === "http:" || url.protocol === "https:";
      } catch {
        return false;
      }
    },
    { message: "Enter a valid URL starting with http:// or https://" },
  )
  .optional()
  .nullable();

const optionalDate = z
  .string()
  .trim()
  .refine((value) => !value || /^\d{4}-\d{2}-\d{2}$/.test(value), {
    message: "Enter a valid date (YYYY-MM-DD)",
  })
  .optional()
  .nullable();

export const projectStatusSchema = z.enum([
  "planning",
  "active",
  "on_hold",
  "completed",
  "cancelled",
]);

export const priorityLevelSchema = z.enum(["low", "medium", "high", "urgent"]);

export const projectMemberRoleSchema = z.enum(["manager", "member"]);

export const projectFormSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, "Project name must be at least 2 characters")
      .max(150, "Project name is too long"),
    code: z
      .string()
      .trim()
      .max(30, "Project code must be 30 characters or fewer")
      .optional()
      .nullable(),
    description: z
      .string()
      .trim()
      .max(2000, "Description is too long")
      .optional()
      .nullable(),
    cover_image_url: optionalUrl,
    status: projectStatusSchema.default("planning"),
    priority: priorityLevelSchema.default("medium"),
    start_date: optionalDate,
    deadline: optionalDate,
    progress: z.coerce
      .number({ invalid_type_error: "Progress must be a number" })
      .int("Progress must be a whole number")
      .min(0, "Progress cannot be less than 0")
      .max(100, "Progress cannot exceed 100")
      .default(0),
  })
  .refine(
    (data) => {
      if (!data.start_date || !data.deadline) return true;
      return data.deadline >= data.start_date;
    },
    {
      message: "Deadline must be on or after the start date",
      path: ["deadline"],
    },
  );

export type ProjectStatus = z.infer<typeof projectStatusSchema>;
export type PriorityLevel = z.infer<typeof priorityLevelSchema>;
export type ProjectMemberRole = z.infer<typeof projectMemberRoleSchema>;
export type ProjectFormValues = z.infer<typeof projectFormSchema>;
