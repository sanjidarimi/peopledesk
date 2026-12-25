import { describe, expect, it } from "vitest";
import { renderHook } from "@testing-library/react";
import { useDocumentMeta } from "@/hooks/useDocumentMeta";

describe("useDocumentMeta", () => {
  it("sets document title, description, and Open Graph tags", () => {
    renderHook(() =>
      useDocumentMeta({
        title: "Features — PeopleDesk",
        description: "Explore PeopleDesk workforce and project management features.",
      }),
    );

    expect(document.title).toBe("Features — PeopleDesk");
    expect(
      document.querySelector('meta[name="description"]')?.getAttribute("content"),
    ).toBe("Explore PeopleDesk workforce and project management features.");
    expect(
      document.querySelector('meta[property="og:title"]')?.getAttribute("content"),
    ).toBe("Features — PeopleDesk");
    expect(
      document.querySelector('meta[property="og:description"]')?.getAttribute("content"),
    ).toBe("Explore PeopleDesk workforce and project management features.");
    expect(
      document.querySelector('meta[property="og:type"]')?.getAttribute("content"),
    ).toBe("website");
  });
});
