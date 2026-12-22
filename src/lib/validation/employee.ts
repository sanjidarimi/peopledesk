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

const optionalText = (max = 200) =>
  z.string().trim().max(max, `Must be ${max} characters or fewer`).optional().nullable();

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

export const employeeTypeSchema = z.enum(["full-time", "part-time", "internship"]);

export const employeeStatusSchema = z.enum([
  "active",
  "on_leave",
  "probation",
  "inactive",
  "terminated",
]);

export const employeeFormSchema = z.object({
  full_name: z
    .string()
    .trim()
    .min(2, "Full name must be at least 2 characters")
    .max(120, "Full name is too long"),
  role: z
    .string()
    .trim()
    .min(2, "Role is required")
    .max(100, "Role is too long"),
  email: z.string().trim().email("Enter a valid email address"),
  employee_type: employeeTypeSchema,
  status: employeeStatusSchema.default("active"),
  department_id: optionalUuid,
  designation_id: optionalUuid,
  work_schedule_id: optionalUuid,
  salary: z.coerce
    .number({ invalid_type_error: "Salary must be a number" })
    .min(0, "Salary cannot be negative")
    .max(999_999_999, "Salary value is too large"),
  join_date: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Enter a valid joining date"),
  employee_code: optionalText(40),
  phone: optionalText(40),
  address: optionalText(300),
  emergency_contact: optionalText(120),
  date_of_birth: optionalDate,
  profile_image_url: optionalUrl,
  github_link: optionalUrl,
  linkedin_link: optionalUrl,
  discord_username: optionalText(80),
  facebook_profile: optionalUrl,
});

export type EmployeeFormValues = z.infer<typeof employeeFormSchema>;

export const myProfileSchema = z.object({
  phone: optionalText(40),
  address: optionalText(300),
  emergency_contact: optionalText(120),
  date_of_birth: optionalDate,
  profile_image_url: optionalUrl,
  github_link: optionalUrl,
  linkedin_link: optionalUrl,
  discord_username: optionalText(80),
  facebook_profile: optionalUrl,
});

export type MyProfileFormValues = z.infer<typeof myProfileSchema>;
