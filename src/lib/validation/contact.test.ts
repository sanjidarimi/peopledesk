import { describe, expect, it } from "vitest";
import { contactFormSchema } from "@/lib/validation/contact";

describe("contactFormSchema", () => {
  it("accepts a valid contact submission", () => {
    const result = contactFormSchema.safeParse({
      name: "Alex Rahman",
      email: "alex@example.com",
      subject: "Question about PeopleDesk",
      message: "We would like to learn more about onboarding our team.",
    });
    expect(result.success).toBe(true);
  });

  it("rejects missing or too-short required fields", () => {
    const result = contactFormSchema.safeParse({
      name: "A",
      email: "",
      subject: "Hi",
      message: "Short",
    });
    expect(result.success).toBe(false);
    if (!result.success) {
      const fields = result.error.issues.map((i) => i.path[0]);
      expect(fields).toContain("name");
      expect(fields).toContain("email");
      expect(fields).toContain("subject");
      expect(fields).toContain("message");
    }
  });

  it("rejects an invalid email format", () => {
    const result = contactFormSchema.safeParse({
      name: "Alex Rahman",
      email: "not-an-email",
      subject: "Inquiry",
      message: "Checking validation for an invalid email address.",
    });
    expect(result.success).toBe(false);
  });

  it("rejects messages exceeding the maximum length", () => {
    const result = contactFormSchema.safeParse({
      name: "Alex Rahman",
      email: "alex@example.com",
      subject: "Long message test",
      message: "a".repeat(2001),
    });
    expect(result.success).toBe(false);
  });
});
