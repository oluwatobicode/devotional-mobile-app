import { z } from "zod";

// Edit profile (Figma 8.7)
export const profileSchema = z.object({
  name: z.string().trim().min(1, "Enter your name"),
  email: z.email("Enter a valid email address"),
  campus: z.string(),
});

export type ProfileSchema = z.infer<typeof profileSchema>;

// Change password (Figma 8.8)
export const changePasswordSchema = z
  .object({
    current: z.string().min(1, "Enter your current password"),
    password: z.string().min(8, "Password must be at least 8 characters"),
    confirm: z.string(),
  })
  .refine((v) => v.password === v.confirm, {
    message: "Passwords don't match",
    path: ["confirm"],
  })
  .refine((v) => v.password !== v.current, {
    message: "Pick a password you haven't used here",
    path: ["password"],
  });

export type ChangePasswordSchema = z.infer<typeof changePasswordSchema>;
