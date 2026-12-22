import { describe, expect, it } from "vitest";
import { departmentSchema, designationSchema } from "@/lib/validation/organization";

const SAMPLE_UUID = "550e8400-e29b-41d4-a716-446655440000";

describe("departmentSchema", () => {
  it("accepts a valid department payload", () => {
    const result = departmentSchema.safeParse({
      name: "Engineering",
      description: "Software development team",
      head_employee_id: SAMPLE_UUID,
    });
    expect(result.success).toBe(true);
  });

  it("allows optional description and empty head_employee_id", () => {
    const result = departmentSchema.safeParse({
      name: "Operations",
      description: "",
      head_employee_id: "",
    });
    expect(result.success).toBe(true);
  });

  it("rejects empty or too-short department names", () => {
    expect(departmentSchema.safeParse({ name: "" }).success).toBe(false);
    expect(departmentSchema.safeParse({ name: "A" }).success).toBe(false);
  });

  it("rejects invalid UUID for head_employee_id", () => {
    expect(
      departmentSchema.safeParse({
        name: "Engineering",
        head_employee_id: "not-a-uuid",
      }).success,
    ).toBe(false);
  });
});

describe("designationSchema", () => {
  it("accepts a valid designation payload", () => {
    const result = designationSchema.safeParse({
      title: "Senior Frontend Engineer",
      department_id: SAMPLE_UUID,
      description: "Leads UI engineering initiatives",
    });
    expect(result.success).toBe(true);
  });

  it("allows unassigned department_id and omitted description", () => {
    const result = designationSchema.safeParse({
      title: "Executive Assistant",
      department_id: null,
    });
    expect(result.success).toBe(true);
  });

  it("rejects empty or too-short designation titles", () => {
    expect(designationSchema.safeParse({ title: "" }).success).toBe(false);
    expect(designationSchema.safeParse({ title: "X" }).success).toBe(false);
  });

  it("rejects invalid UUID for department_id", () => {
    expect(
      designationSchema.safeParse({
        title: "QA Engineer",
        department_id: "invalid-id",
      }).success,
    ).toBe(false);
  });
});
