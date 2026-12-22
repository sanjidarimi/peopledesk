import { z } from "zod";

const optionalUuid = z
  .string()
  .trim()
  .refine(
    (value) => !value || z.string().uuid().safeParse(value).success,
    { message: "Select a valid option" },
  )
  .optional()
  .nullable();

const optionalDescription = z
  .string()
  .trim()
  .max(500, "Description must be 500 characters or fewer")
  .optional()
  .nullable();

export const departmentSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Department name must be at least 2 characters")
    .max(100, "Department name is too long"),
  description: optionalDescription,
  head_employee_id: optionalUuid,
});

export const designationSchema = z.object({
  title: z
    .string()
    .trim()
    .min(2, "Designation title must be at least 2 characters")
    .max(100, "Designation title is too long"),
  department_id: optionalUuid,
  description: optionalDescription,
});

export type DepartmentFormValues = z.infer<typeof departmentSchema>;
export type DesignationFormValues = z.infer<typeof designationSchema>;
