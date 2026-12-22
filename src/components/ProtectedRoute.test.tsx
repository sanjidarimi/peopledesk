import { describe, expect, it, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { ProtectedRoute } from "@/components/ProtectedRoute";

const mockUseAuth = vi.fn();

vi.mock("@/hooks/useAuth", () => ({
  useAuth: () => mockUseAuth(),
}));

describe("ProtectedRoute", () => {
  beforeEach(() => {
    mockUseAuth.mockReset();
  });

  it("renders children when user has an allowed role", () => {
    mockUseAuth.mockReturnValue({
      user: { id: "u1" },
      role: "admin",
      loading: false,
    });

    render(
      <MemoryRouter>
        <ProtectedRoute allowedRoles={["admin"]}>
          <div>Secret Admin Content</div>
        </ProtectedRoute>
      </MemoryRouter>,
    );

    expect(screen.getByText("Secret Admin Content")).toBeInTheDocument();
  });

  it("blocks access with 403 UI when role is not allowed", () => {
    mockUseAuth.mockReturnValue({
      user: { id: "u2" },
      role: "employee",
      loading: false,
    });

    render(
      <MemoryRouter>
        <ProtectedRoute allowedRoles={["admin"]}>
          <div>Secret Admin Content</div>
        </ProtectedRoute>
      </MemoryRouter>,
    );

    expect(screen.queryByText("Secret Admin Content")).not.toBeInTheDocument();
    expect(screen.getByText(/access denied/i)).toBeInTheDocument();
  });

  it("renders nothing sensitive while loading", () => {
    mockUseAuth.mockReturnValue({
      user: null,
      role: null,
      loading: true,
    });

    render(
      <MemoryRouter>
        <ProtectedRoute allowedRoles={["admin"]}>
          <div>Secret Admin Content</div>
        </ProtectedRoute>
      </MemoryRouter>,
    );

    expect(screen.queryByText("Secret Admin Content")).not.toBeInTheDocument();
  });
});
