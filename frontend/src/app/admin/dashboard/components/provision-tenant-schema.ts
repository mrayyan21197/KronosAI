import { z } from "zod";

export const provisionTenantSchema = z.object({
  organizationName: z.string().min(1, "Organization name is required"),
  slug: z
    .string()
    .min(1, "Organization slug is required")
    .regex(
      /^[a-z0-9-]+$/,
      "Slug must be lowercase letters, numbers, and hyphens only",
    ),
  scoringThreshold: z.number().min(0).max(100),
  adminName: z.string().min(1, "Administrator name is required"),
  adminEmail: z.string().email("Business email must be valid"),
  adminPassword: z
    .string()
    .min(8, "Temporary password must be at least 8 characters"),
});

export type ProvisionTenantFormValues = z.infer<typeof provisionTenantSchema>;

export const defaultProvisionValues: ProvisionTenantFormValues = {
  organizationName: "",
  slug: "",
  scoringThreshold: 70,
  adminName: "",
  adminEmail: "",
  adminPassword: "",
};
