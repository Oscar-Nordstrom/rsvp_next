"use server";

import { redirect } from "next/navigation";
import { createAdminSession, verifyAdminPassword } from "@/lib/admin/auth";
import { canAttempt, recordFailure } from "@/lib/rateLimit";

export async function login(formData: FormData) {
  if (!(await canAttempt("admin"))) {
    redirect("/admin/login?error=2");
  }

  const password = formData.get("password");

  if (typeof password !== "string" || !verifyAdminPassword(password)) {
    await recordFailure("admin");
    redirect("/admin/login?error=1");
  }

  await createAdminSession();
  redirect("/admin");
}
