import { z } from "zod";

export const eventFormSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(1, "Event title is required")
      .max(150, "Event title is too long"),
    description: z
      .string()
      .trim()
      .max(5000, "Description must be 5000 characters or fewer")
      .optional()
      .nullable(),
    event_date: z.string().trim().optional().nullable(),
    send_to_all: z.boolean().default(false),
    recipients: z.array(z.string().uuid("Select valid recipients")).default([]),
  })
  .refine((data) => data.send_to_all || data.recipients.length > 0, {
    message: "Select at least one recipient or send to all employees",
    path: ["recipients"],
  });

export type EventFormValues = z.infer<typeof eventFormSchema>;
