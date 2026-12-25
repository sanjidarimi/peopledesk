import { describe, expect, it } from "vitest";
import { getSafeRedirectPath } from "@/lib/routing";

describe("getSafeRedirectPath", () => {
  it("returns /dashboard when location state is missing", () => {
    expect(getSafeRedirectPath(null)).toBe("/dashboard");
    expect(getSafeRedirectPath(undefined)).toBe("/dashboard");
    expect(getSafeRedirectPath({})).toBe("/dashboard");
  });

  it("preserves safe internal deep links including search and hash", () => {
    expect(
      getSafeRedirectPath({
        from: { pathname: "/projects/123", search: "?tab=tasks", hash: "#top" },
      }),
    ).toBe("/projects/123?tab=tasks#top");
  });

  it("rejects protocol-relative external redirects and auth loop paths", () => {
    expect(getSafeRedirectPath({ from: { pathname: "//evil.com" } })).toBe("/dashboard");
    expect(getSafeRedirectPath({ from: { pathname: "/login" } })).toBe("/dashboard");
    expect(getSafeRedirectPath({ from: { pathname: "/reset-password" } })).toBe("/dashboard");
  });
});
