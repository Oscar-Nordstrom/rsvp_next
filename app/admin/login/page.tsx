import type { Metadata } from "next";
import SubmitButton from "@/app/_components/SubmitButton";
import { login } from "./actions";
import FloralFrame, { FloralDivider } from "@/app/_components/FloralCorners";

export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default async function AdminLoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;

  return (
    <FloralFrame>
      <main className="stagger flex flex-1 flex-col items-center justify-center gap-6 text-center">
        <div>
          <h1 className="font-display text-4xl font-semibold text-foreground">
            Admin login
          </h1>
          <div className="mt-3">
            <FloralDivider />
          </div>
        </div>
        <form action={login} className="flex w-full max-w-xs flex-col gap-3">
          <input
            type="password"
            name="password"
            placeholder="Password"
            required
            autoFocus
            className="rounded-md border border-border bg-transparent px-3 py-2 text-center text-sm"
          />
          <SubmitButton>Log in</SubmitButton>
          {error && (
            <p className="animate-fade-up text-sm text-danger">
              {error === "2"
                ? "Too many attempts. Please wait a few minutes and try again."
                : "Incorrect password."}
            </p>
          )}
        </form>
      </main>
    </FloralFrame>
  );
}
