import { describe, expect, it } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import ContactPage from "@/pages/public/ContactPage";

describe("ContactPage", () => {
  it("shows inline validation errors when submitting an empty form", async () => {
    render(
      <MemoryRouter>
        <ContactPage />
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByRole("button", { name: /submit message/i }));

    await waitFor(() => {
      expect(screen.getByText(/name must be at least 2 characters/i)).toBeInTheDocument();
      expect(screen.getByText(/email address is required/i)).toBeInTheDocument();
      expect(screen.getByText(/subject must be at least 3 characters/i)).toBeInTheDocument();
      expect(screen.getByText(/message must be at least 10 characters/i)).toBeInTheDocument();
    });
  });

  it("shows honest unconfigured error state and never fakes success on valid submit", async () => {
    render(
      <MemoryRouter>
        <ContactPage />
      </MemoryRouter>,
    );

    fireEvent.change(screen.getByLabelText(/^name$/i), {
      target: { value: "Alex Rahman" },
    });
    fireEvent.change(screen.getByLabelText(/^email$/i), {
      target: { value: "alex@example.com" },
    });
    fireEvent.change(screen.getByLabelText(/^subject$/i), {
      target: { value: "Onboarding Question" },
    });
    fireEvent.change(screen.getByLabelText(/^message$/i), {
      target: { value: "We would like to learn more about PeopleDesk." },
    });

    fireEvent.click(screen.getByRole("button", { name: /submit message/i }));

    await waitFor(() => {
      const alerts = screen.getAllByRole("alert");
      expect(alerts.some((el) => /message not sent/i.test(el.textContent ?? ""))).toBe(true);
    });
    expect(screen.queryByText(/message sent/i)).not.toBeInTheDocument();
  });
});
