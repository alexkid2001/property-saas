"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { loginSchema, signupSchema } from "@property-saas/shared";
import { LOGIN_PATH, safeNextPath } from "@/lib/auth/redirects";
import { createClient } from "@/lib/supabase/server";

export type AuthFormState = {
  message?: string;
  fieldErrors?: Partial<Record<"email" | "password" | "fullName", string[]>>;
  /** Echoed back so React's post-action form reset doesn't wipe what the user typed. */
  values?: { email?: string; fullName?: string };
  /** Set after signup when the user must confirm their email before logging in. */
  confirmationSent?: boolean;
};

function textField(formData: FormData, name: string): string {
  const value = formData.get(name);
  return typeof value === "string" ? value : "";
}

export async function login(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const values = { email: textField(formData, "email") };
  const parsed = loginSchema.safeParse({
    email: values.email,
    password: textField(formData, "password"),
  });
  if (!parsed.success) {
    return { values, fieldErrors: z.flattenError(parsed.error).fieldErrors };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error) {
    // Same message for unknown email and wrong password: don't reveal which accounts exist.
    return { values, message: "Invalid email or password." };
  }

  redirect(safeNextPath(textField(formData, "next")));
}

export async function signup(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const values = { email: textField(formData, "email"), fullName: textField(formData, "fullName") };
  const parsed = signupSchema.safeParse({ ...values, password: textField(formData, "password") });
  if (!parsed.success) {
    return { values, fieldErrors: z.flattenError(parsed.error).fieldErrors };
  }

  const origin = (await headers()).get("origin");
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      data: { full_name: parsed.data.fullName },
      emailRedirectTo: origin ? `${origin}/auth/callback` : undefined,
    },
  });
  if (error) {
    return { values, message: error.message };
  }

  // With email confirmation enabled Supabase returns no session until the link is clicked.
  if (!data.session) {
    return { confirmationSent: true };
  }
  redirect("/properties");
}

export async function logout(): Promise<void> {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect(LOGIN_PATH);
}
