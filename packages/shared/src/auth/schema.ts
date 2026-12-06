import { z } from "zod";

const email = z.email("Enter a valid email address.").trim().toLowerCase();

export const loginSchema = z.object({
  email,
  password: z.string().min(1, "Enter your password."),
});

export const signupSchema = z.object({
  fullName: z.string().trim().min(1, "Enter your full name.").max(150, "Use at most 150 characters."),
  email,
  // Complexity rules beyond length are left to Supabase Auth's configured policy.
  password: z.string().min(8, "Use at least 8 characters.").max(72, "Use at most 72 characters."),
});

export type LoginInput = z.infer<typeof loginSchema>;
export type SignupInput = z.infer<typeof signupSchema>;
