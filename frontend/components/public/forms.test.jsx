// @vitest-environment jsdom
// Tests the forms test module.
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
const { submitContact } = vi.hoisted(() => ({
  submitContact: vi.fn(async (entry) => entry),
}));
vi.mock("../../lib/api", () => ({
  apiClient: { submitContact },
}));
import { ContactForm } from "./contact-form";
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});
describe("public forms", () => {
  it("rejects invalid contact details and shows success after a valid submission", async () => {
    const user = userEvent.setup();
    render(<ContactForm />);
    await user.click(
      screen.getByRole("button", { name: /save sample message/i }),
    );
    expect(screen.getByRole("alert")).toBeTruthy();
    expect(submitContact).not.toHaveBeenCalled();
    await user.type(screen.getByLabelText("Name"), "Taylor Traveler");
    await user.type(screen.getByLabelText("Email"), "taylor@example.com");
    await user.type(
      screen.getByLabelText("Message"),
      "I have a question about planning a trip.",
    );
    await user.click(
      screen.getByRole("button", { name: /save sample message/i }),
    );
    expect((await screen.findByRole("status")).textContent).toContain(
      "It wasn’t sent",
    );
    expect(submitContact).toHaveBeenCalledWith(
      expect.objectContaining({ topic: "general", name: "Taylor Traveler" }),
    );
  });
});
