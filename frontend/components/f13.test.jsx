// Tests F13 delete confirmations.
// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router-dom";
import { MockApiClient } from "../lib/api/mock-client.js";
import AccountPage from "./settings/account-page.jsx";
import DataPage from "./settings/data-page.jsx";
import { AuthProvider } from "../lib/auth/auth-context.jsx";
import { mockAuthProvider } from "../lib/auth/mock-provider.js";

afterEach(async () => {
  cleanup();
  await mockAuthProvider.signOut();
  window.localStorage.clear();
});

function wrap(ui) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <MemoryRouter>
      <QueryClientProvider client={queryClient}>{ui}</QueryClientProvider>
    </MemoryRouter>,
  );
}

describe("F13", () => {
  it("shows the account email and changes its password only after verification", async () => {
    const email = "settings@demo.test";
    await mockAuthProvider.signUp({
      name: "Settings Tester",
      email,
      password: "old-demo-password",
      termsAccepted: true,
    });
    const user = userEvent.setup();
    wrap(
      <AuthProvider>
        <AccountPage />
      </AuthProvider>,
    );
    expect(screen.getByText(email)).toBeTruthy();
    const currentPassword = screen.getByLabelText("Current password");
    await user.type(currentPassword, "wrong-password");
    await user.type(screen.getByLabelText("New password"), "new-demo-password");
    const button = screen.getByRole("button", { name: "Change password" });
    await user.click(button);
    expect(
      await screen.findByText("The current password is incorrect."),
    ).toBeTruthy();
    await user.clear(currentPassword);
    await user.type(currentPassword, "old-demo-password");
    await user.click(button);
    expect(await screen.findByText("Password changed.")).toBeTruthy();
    await expect(
      mockAuthProvider.signIn({ email, password: "old-demo-password" }),
    ).rejects.toThrow();
    await expect(
      mockAuthProvider.signIn({ email, password: "new-demo-password" }),
    ).resolves.toMatchObject({ email });
  });
  it("delete data stays disabled until DELETE is typed", async () => {
    const client = new MockApiClient();
    const user = userEvent.setup();
    wrap(<DataPage client={client} />);
    const button = screen.getByRole("button", { name: /delete my data/i });
    expect(button.disabled).toBe(true);
    await user.type(screen.getByPlaceholderText(/type delete/i), "DELETE");
    expect(button.disabled).toBe(false);
  });
});
