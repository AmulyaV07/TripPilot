// Signs a Playwright page in as a demo account without using the auth form.
// The session cookie is only accepted when its account exists in localStorage.
const ACCOUNTS_KEY = "trippilot.accounts.v1";

export async function seedSession(page, { id, name, email, baseURL }) {
  const session = { id, name, email, createdAt: new Date().toISOString() };
  await page.addInitScript(
    ({ key, account }) => {
      try {
        const existing = JSON.parse(window.localStorage.getItem(key) ?? "[]");
        if (!existing.some((entry) => entry.email === account.email)) {
          existing.push(account);
          window.localStorage.setItem(key, JSON.stringify(existing));
        }
      } catch {
        // Blocked storage simply leaves the page signed out.
      }
    },
    {
      key: ACCOUNTS_KEY,
      account: { ...session, salt: "e2e-salt", passwordHash: "e2e-hash" },
    },
  );
  await page.context().addCookies([
    {
      name: "trippilot_demo_session",
      value: encodeURIComponent(JSON.stringify(session)),
      url: baseURL,
      sameSite: "Lax",
    },
  ]);
}
