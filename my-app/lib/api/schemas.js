import { z } from "zod";

export const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .max(254, "Email cannot exceed 254 characters.")
    .email("Please provide a valid email address.")
    .toLowerCase(),
  password: z
    .string()
    .min(1, "Password is required.")
    .max(128, "Password cannot exceed 128 characters."),
});

export const registerSchema = z
  .object({
    fullName: z
      .string()
      .trim()
      .min(1, "Full name is required.")
      .max(100, "Full name cannot exceed 100 characters."),
    email: z
      .string()
      .trim()
      .max(254, "Email cannot exceed 254 characters.")
      .email("Please provide a valid email address.")
      .toLowerCase(),
    password: z
      .string()
      .min(8, "Password must be at least 8 characters long.")
      .max(128, "Password cannot exceed 128 characters."),
    confirmPassword: z.string().min(1, "Please confirm your password.").max(128, "Password cannot exceed 128 characters."),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });

export const updatePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, "Current password is required.").max(128, "Password cannot exceed 128 characters."),
    newPassword: z
      .string()
      .min(8, "New password must be at least 8 characters long.")
      .max(128, "New password cannot exceed 128 characters."),
    confirmPassword: z.string().min(1, "Please confirm your new password.").max(128, "Password cannot exceed 128 characters."),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });

export const updateProfileSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(1, "Full name is required.")
    .max(100, "Full name cannot exceed 100 characters."),
  email: z
    .string()
    .trim()
    .max(254, "Email cannot exceed 254 characters.")
    .email("Please provide a valid email address.")
    .toLowerCase(),
  // S4: required by the route when the e-mail changes.
  currentPassword: z.string().max(128, "Password cannot exceed 128 characters.").optional(),
});

