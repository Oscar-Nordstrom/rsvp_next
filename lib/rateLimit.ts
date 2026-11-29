import "server-only";
import { headers } from "next/headers";
import { createSupabaseServerClient } from "@/lib/supabase/server";

// Backed by the `rate_limit` Postgres function (see supabase/schema.sql), so
// limits are shared by every server instance — an in-memory counter would
// reset on each serverless cold start and differ between instances.

interface Rule {
  key: string;
  max: number;
  windowSeconds: number;
}

let warnedMissing = false;

async function clientIp() {
  const h = await headers();
  return (
    h.get("x-real-ip") ??
    h.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    "unknown"
  );
}

async function apply(rules: Rule[], increment: boolean) {
  const supabase = createSupabaseServerClient();
  const results = await Promise.all(
    rules.map((rule) =>
      supabase.rpc("rate_limit", {
        p_key: rule.key,
        p_max: rule.max,
        p_window_seconds: rule.windowSeconds,
        p_increment: increment,
      }),
    ),
  );

  for (const { data, error } of results) {
    if (error) {
      // Fail open: a missing migration or a hiccup in the limiter must not
      // lock real guests out of the site. Make it loud in the logs instead.
      if (error.code !== "PGRST202" || !warnedMissing) {
        console.error(
          error.code === "PGRST202"
            ? "Rate limiting is disabled: run supabase/schema.sql to create the rate_limit function."
            : `Rate limit check failed: ${error.message}`,
        );
        if (error.code === "PGRST202") warnedMissing = true;
      }
      continue;
    }
    if (data === false) return false;
  }
  return true;
}

async function rulesFor(scope: "invite" | "admin") {
  const ip = await clientIp();
  return scope === "invite"
    ? [
        // Wrong invite codes: generous enough for typos, far too slow to
        // guess codes. The global cap bounds attackers rotating IPs.
        { key: `invite:${ip}`, max: 20, windowSeconds: 15 * 60 },
        { key: "invite:*", max: 500, windowSeconds: 60 * 60 },
      ]
    : [
        // Wrong admin passwords.
        { key: `admin:${ip}`, max: 5, windowSeconds: 15 * 60 },
        { key: "admin:*", max: 50, windowSeconds: 60 * 60 },
      ];
}

/** Whether this visitor may make another attempt (doesn't count one). */
export async function canAttempt(scope: "invite" | "admin") {
  return apply(await rulesFor(scope), false);
}

/** Records a failed attempt (wrong invite code / wrong password). */
export async function recordFailure(scope: "invite" | "admin") {
  await apply(await rulesFor(scope), true);
}
