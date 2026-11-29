import { randomInt } from "crypto";

// Crockford's base32 alphabet: digits + uppercase letters minus I, L, O, U,
// which are easy to misread or mistype when a guest copies a code by hand.
const TOKEN_CHARS = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";
const TOKEN_LENGTH = 5;

export function generateGuestToken() {
  let token = "";
  for (let i = 0; i < TOKEN_LENGTH; i++) {
    token += TOKEN_CHARS[randomInt(TOKEN_CHARS.length)];
  }
  return token;
}

// Anything a guest could legitimately type or have in their link: letters
// and digits only. Checked before touching the database — both to skip
// pointless queries and because `ilike` would treat `%`, `_` (and
// PostgREST's `*`) as wildcards, letting e.g. "A%" open someone else's invite.
export function isPlausibleToken(value: string) {
  return /^[0-9A-Za-z]{1,32}$/.test(value);
}
