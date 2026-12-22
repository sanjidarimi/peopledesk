import { z } from "zod";

export type BadgeVariant = "default" | "secondary" | "destructive" | "outline";

export const leaveTypeSchema = z.enum([
  "annual",
  "sick",
  "casual",
  "unpaid",
  "other",
]);

export const leaveStatusSchema = z.enum([
  "pending",
  "approved",
  "rejected",
  "cancelled",
]);

export type LeaveType = z.infer<typeof leaveTypeSchema>;
export type LeaveStatus = z.infer<typeof leaveStatusSchema>;

export const LEAVE_TYPES: LeaveType[] = [
  "annual",
  "sick",
  "casual",
  "unpaid",
  "other",
];

export const LEAVE_STATUSES: LeaveStatus[] = [
  "pending",
  "approved",
  "rejected",
  "cancelled",
];

export const LEAVE_TYPE_LABELS: Record<LeaveType, string> = {
  annual: "Annual Leave",
  sick: "Sick Leave",
  casual: "Casual Leave",
  unpaid: "Unpaid Leave",
  other: "Other",
};

export const LEAVE_STATUS_LABELS: Record<LeaveStatus, string> = {
  pending: "Pending",
  approved: "Approved",
  rejected: "Rejected",
  cancelled: "Cancelled",
};

export const LEAVE_STATUS_VARIANTS: Record<LeaveStatus, BadgeVariant> = {
  pending: "outline",
  approved: "default",
  rejected: "destructive",
  cancelled: "secondary",
};

const dateStringSchema = z
  .string()
  .trim()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Enter a valid date (YYYY-MM-DD)");

export const leaveRequestSchema = z
  .object({
    leave_type: leaveTypeSchema,
    start_date: dateStringSchema,
    end_date: dateStringSchema,
    total_days: z.coerce
      .number({ invalid_type_error: "Total days must be a number" })
      .positive("Total days must be greater than 0")
      .max(365, "Total days cannot exceed 365"),
    reason: z
      .string()
      .trim()
      .max(1000, "Reason must be 1000 characters or fewer")
      .optional()
      .nullable(),
  })
  .refine((data) => data.end_date >= data.start_date, {
    message: "End date must be on or after the start date",
    path: ["end_date"],
  });

export const leaveReviewSchema = z.object({
  status: z.enum(["approved", "rejected"]),
  review_notes: z
    .string()
    .trim()
    .max(1000, "Review notes must be 1000 characters or fewer")
    .optional()
    .nullable(),
});

export type LeaveRequestFormValues = z.infer<typeof leaveRequestSchema>;
export type LeaveReviewFormValues = z.infer<typeof leaveReviewSchema>;
