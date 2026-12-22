import { describe, expect, it } from "vitest";
import { employeeFormSchema, myProfileSchema } from "@/lib/validation/employee";

const validEmployee = {
  full_name: "Jane Doe",
  role: "Software Engineer",
  email: "jane@company.com",
  employee_type: "full-time" as const,
  status: "active" as const,
  salary: 50000,
  join_date: "2025-01-15",
  employee_code: "EMP-001",
  phone: "+8801700000000",
  address: "Dhaka, Bangladesh",
  emergency_contact: "John Doe +8801700000001",
  date_of_birth: "1995-06-20",
  profile_image_url: "https://example.com/avatar.png",
  github_link: "https://github.com/janedoe",
  linkedin_link: "https://linkedin.com/in/janedoe",
  discord_username: "janedoe",
  facebook_profile: "https://facebook.com/janedoe",
};

describe("employeeFormSchema", () => {
  it("accepts a valid employee payload", () => {
    const result = employeeFormSchema.safeParse(validEmployee);
    expect(result.success).toBe(true);
  });

  it("rejects empty required fields", () => {
    const result = employeeFormSchema.safeParse({
      ...validEmployee,
      full_name: "A",
      role: "",
    });
    expect(result.success).toBe(false);
  });

  it("rejects invalid email addresses", () => {
    const result = employeeFormSchema.safeParse({
      ...validEmployee,
      email: "not-an-email",
    });
    expect(result.success).toBe(false);
  });

  it("rejects negative salaries and coerces numeric strings", () => {
    expect(
      employeeFormSchema.safeParse({ ...validEmployee, salary: -100 }).success,
    ).toBe(false);

    const coerced = employeeFormSchema.safeParse({
      ...validEmployee,
      salary: "75000",
    });
    expect(coerced.success).toBe(true);
    if (coerced.success) {
      expect(coerced.data.salary).toBe(75000);
    }
  });

  it("rejects malformed URLs and non-http protocols", () => {
    expect(
      employeeFormSchema.safeParse({
        ...validEmployee,
        github_link: "javascript:alert(1)",
      }).success,
    ).toBe(false);

    expect(
      employeeFormSchema.safeParse({
        ...validEmployee,
        linkedin_link: "not-a-url",
      }).success,
    ).toBe(false);
  });

  it("allows empty optional URL strings", () => {
    const result = employeeFormSchema.safeParse({
      ...validEmployee,
      profile_image_url: "",
      github_link: "",
      linkedin_link: "",
      facebook_profile: "",
    });
    expect(result.success).toBe(true);
  });

  it("rejects invalid join_date format", () => {
    const result = employeeFormSchema.safeParse({
      ...validEmployee,
      join_date: "15/01/2025",
    });
    expect(result.success).toBe(false);
  });
});

describe("myProfileSchema", () => {
  it("accepts valid self-service profile fields", () => {
    const result = myProfileSchema.safeParse({
      phone: "+8801700000000",
      address: "Rangpur",
      emergency_contact: "Family +8801800000000",
      date_of_birth: "1996-02-10",
      profile_image_url: "https://example.com/photo.jpg",
      github_link: "https://github.com/user",
      linkedin_link: "",
      discord_username: "user123",
      facebook_profile: "",
    });
    expect(result.success).toBe(true);
  });

  it("rejects invalid date_of_birth and malformed URLs", () => {
    expect(
      myProfileSchema.safeParse({ date_of_birth: "02-10-1996" }).success,
    ).toBe(false);
    expect(
      myProfileSchema.safeParse({ facebook_profile: "ftp://example.com" }).success,
    ).toBe(false);
  });
});
