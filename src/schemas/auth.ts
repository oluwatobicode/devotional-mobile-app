import { z } from "zod";

// sign-in schema
export const signInSchema = z.object({
  email: z.email("Enter a valid email address"),
  password: z.string().min(1, "Enter your password"),
});

export type SignInSchema = z.infer<typeof signInSchema>;

// sign-up schema
export const signUpSchema = z.object({
  name: z.string().min(1, "Enter your name"),
  email: z.email("Enter a valid email address"),
  password: z.string().min(8, "Password must be at least 8 characters"),
});

export type SignUpSchema = z.infer<typeof signUpSchema>;

// forgot-password schema
export const emailSchema = z.object({
  email: z.email("Enter a valid email address"),
});

export type EmailSchema = z.infer<typeof emailSchema>;

// new-password schema
export const newPasswordSchema = z
  .object({
    password: z.string().min(8, "Password must be at least 8 characters"),
    confirm: z.string(),
  })
  .refine((v) => v.password === v.confirm, {
    message: "Passwords don't match",
    path: ["confirm"],
  });

export type NewPasswordSchema = z.infer<typeof newPasswordSchema>;
