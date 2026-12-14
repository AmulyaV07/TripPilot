// Stores demo accounts in this browser so sign-in can verify a password.
// Not a security boundary: the hash only keeps plaintext passwords out of
// localStorage, and clearing site data removes every account.
import { authSessionSchema } from "@trippilot/shared/schemas";

const ACCOUNTS_KEY = "trippilot.accounts.v1";

export const normalizeEmail = (email = "") =>
  String(email).trim().toLowerCase();

// FNV-1a: deterministic, synchronous and adequate for a local demo credential.
function demoHash(value) {
  let hash = 0x811c9dc5;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash.toString(16).padStart(8, "0");
}

function storage() {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage ?? null;
  } catch {
    return null;
  }
}

function readAccounts() {
  const store = storage();
  if (!store) return [];
  try {
    const parsed = JSON.parse(store.getItem(ACCOUNTS_KEY) ?? "[]");
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (entry) =>
        entry &&
        typeof entry.email === "string" &&
        typeof entry.passwordHash === "string" &&
        typeof entry.salt === "string",
    );
  } catch {
    return [];
  }
}

function writeAccounts(accounts) {
  storage()?.setItem(ACCOUNTS_KEY, JSON.stringify(accounts));
}

const hashFor = (salt, password) => demoHash(`${salt}:${password}`);
const newSalt = () =>
  globalThis.crypto?.randomUUID?.() ?? Math.random().toString(36).slice(2);

export function findAccount(email) {
  const wanted = normalizeEmail(email);
  return readAccounts().find((entry) => entry.email === wanted) ?? null;
}

export function emailExists(email) {
  return Boolean(findAccount(email));
}

export function registerAccount({ name, email, password }) {
  const accounts = readAccounts();
  const normalized = normalizeEmail(email);
  if (accounts.some((entry) => entry.email === normalized)) return null;
  const salt = newSalt();
  const account = {
    id: `acct-${globalThis.crypto?.randomUUID?.() ?? Date.now()}`,
    name: String(name ?? "").trim() || normalized.split("@")[0],
    email: normalized,
    salt,
    passwordHash: hashFor(salt, password),
    createdAt: new Date().toISOString(),
  };
  accounts.push(account);
  writeAccounts(accounts);
  return account;
}

// Returns the account when the password matches, otherwise null.
export function verifyAccount({ email, password }) {
  const account = findAccount(email);
  if (!account) return null;
  return account.passwordHash === hashFor(account.salt, password)
    ? account
    : null;
}

export function setAccountPassword({ email, password }) {
  const normalized = normalizeEmail(email);
  const accounts = readAccounts();
  const index = accounts.findIndex((entry) => entry.email === normalized);
  if (index === -1) return false;
  const salt = newSalt();
  accounts[index] = {
    ...accounts[index],
    salt,
    passwordHash: hashFor(salt, password),
    updatedAt: new Date().toISOString(),
  };
  writeAccounts(accounts);
  return true;
}

export function accountToSession(account) {
  return authSessionSchema.parse({
    id: account.id,
    name: account.name,
    email: account.email,
    createdAt: account.createdAt,
  });
}
