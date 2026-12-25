import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { PublicNavbar } from "@/components/public/PublicNavbar";

const mockUseAuth = vi.fn();

vi.mock("@/hooks/useAuth", () => ({
  useAuth: () => mockUseAuth(),
}));

describe("PublicNavbar", () => {
  beforeEach(() => {
    mockUseAuth.mockReset();
    window.localStorage.clear();
    document.documentElement.classList.remove("dark");
  });

  it("renders public links, Login, Get Started, and mobile menu button when signed out", () => {
    mockUseAuth.mockReturnValue({ user: null });

    render(
      <MemoryRouter>
        <PublicNavbar />
      </MemoryRouter>,
    );

    expect(screen.getByRole("link", { name: /^home$/i })).toHaveAttribute("href", "/");
    expect(screen.getByRole("link", { name: /^about$/i })).toHaveAttribute("href", "/about");
    expect(screen.getByRole("link", { name: /^features$/i })).toHaveAttribute("href", "/features");
    expect(screen.getByRole("link", { name: /^faq$/i })).toHaveAttribute("href", "/faq");
    expect(screen.getByRole("link", { name: /^contact$/i })).toHaveAttribute("href", "/contact");
    expect(screen.getByRole("link", { name: /^login$/i })).toHaveAttribute("href", "/login");
    expect(screen.getByRole("link", { name: /get started/i })).toHaveAttribute("href", "/contact");
    expect(screen.getByRole("button", { name: /open navigation menu/i })).toBeInTheDocument();
  });

  it("renders Dashboard link instead of Login when signed in", () => {
    mockUseAuth.mockReturnValue({ user: { id: "u1" } });

    render(
      <MemoryRouter>
        <PublicNavbar />
      </MemoryRouter>,
    );

    expect(screen.getByRole("link", { name: /dashboard/i })).toHaveAttribute("href", "/dashboard");
    expect(screen.queryByRole("link", { name: /^login$/i })).not.toBeInTheDocument();
  });

  it("toggles dark mode class and persists theme preference", () => {
    mockUseAuth.mockReturnValue({ user: null });

    render(
      <MemoryRouter>
        <PublicNavbar />
      </MemoryRouter>,
    );

    const toggle = screen.getByRole("button", { name: /switch to dark mode/i });
    fireEvent.click(toggle);
    expect(document.documentElement.classList.contains("dark")).toBe(true);
    expect(window.localStorage.getItem("peopledesk-theme")).toBe("dark");
  });
});
