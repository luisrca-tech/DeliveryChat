import { z } from "zod";

export const registrationSchema = z
  .object({
    companyName: z.string().min(1, "Company name is required").trim(),
    subdomain: z
      .string()
      .toLowerCase()
      .trim()
      .min(1, "Subdomain is required")
      .max(63, "Subdomain must be at most 63 characters")
      .regex(
        /^[a-z0-9-]+$/,
        "Only lowercase letters, numbers, and hyphens allowed",
      )
      .refine(
        (val) => !val.startsWith("-") && !val.endsWith("-"),
        "Subdomain cannot start or end with a hyphen",
      )
      .refine(
        (val) => !val.includes("--"),
        "Subdomain cannot contain consecutive hyphens",
      ),
    fullName: z.string().min(1, "Full name is required").trim(),
    email: z
      .string()
      .min(1, "Email is required")
      .email("Please enter a valid email address"),
    password: z.string().min(8, "Password must be at least 8 characters"),
    confirmPassword: z.string().min(1, "Please confirm your password"),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

export type RegistrationFormData = z.infer<typeof registrationSchema>;
