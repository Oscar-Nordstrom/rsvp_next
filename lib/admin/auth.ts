import "server-only";
import { cookies } from "next/headers";
import { createHash, createHmac, scryptSync, timingSafeEqual } from "crypto";

const COOKIE_NAME = "admin_session";
const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 30;

function getAdminPassword() {
  const password = process.env.ADMIN_PASSWORD;
  if (!password) {
    throw new Error("Missing ADMIN_PASSWORD environment variable");
  }
  return password;
}

// Sessions are signed with a key *derived* from the password via scrypt
// (deliberately slow), so a leaked cookie can't be cheaply brute-forced back
// into the password the way a plain hash could. Changing ADMIN_PASSWORD
// still invalidates every session. Memoized: scrypt is slow by design.
let cachedKey: { password: string; key: Buffer } | null = null;
function signingKey() {
  const password = getAdminPassword();
  if (cachedKey?.password !== password) {
    cachedKey = {
      password,
      key: scryptSync(password, "rsvp-admin-session-v1", 32),
    };
  }
  return cachedKey.key;
}

function sign(expiresAt: number) {
  return createHmac("sha256", signingKey())
    .update(`admin:${expiresAt}`)
    .digest("hex");
}

// Compares fixed-length digests so neither the result nor the timing
// leaks anything (including the inputs' lengths).
function safeEqual(a: string, b: string) {
  return timingSafeEqual(
    createHash("sha256").update(a).digest(),
    createHash("sha256").update(b).digest(),
  );
}

export function verifyAdminPassword(password: string) {
  return safeEqual(password, getAdminPassword());
}

export async function createAdminSession() {
  // The expiry is part of the signed value, so it's enforced server-side
  // even if a browser keeps the cookie longer than `maxAge`.
  const expiresAt = Math.floor(Date.now() / 1000) + SESSION_MAX_AGE_SECONDS;
  const cookieStore = await cookies();
  cookieStore.set(COOKIE_NAME, `${expiresAt}.${sign(expiresAt)}`, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_MAX_AGE_SECONDS,
  });
}

export async function destroyAdminSession() {
  const cookieStore = await cookies();
  cookieStore.delete(COOKIE_NAME);
}

export async function isAdmin() {
  const cookieStore = await cookies();
  const value = cookieStore.get(COOKIE_NAME)?.value;
  if (!value) return false;

  const [expiresRaw, signature, ...rest] = value.split(".");
  const expiresAt = Number(expiresRaw);
  if (rest.length > 0 || !signature || !Number.isSafeInteger(expiresAt)) {
    return false;
  }
  if (expiresAt * 1000 < Date.now()) return false;

  return safeEqual(signature, sign(expiresAt));
}
