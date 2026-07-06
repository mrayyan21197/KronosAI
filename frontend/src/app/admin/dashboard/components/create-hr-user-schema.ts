import { z } from "zod";

export const createHrUserSchema = z.object({
  organizationId: z.string().min(1, "Organization is required"),
  name: z.string().min(1, "Full name is required"),
  email: z.string().email("Business email must be valid"),
  password: z
    .string()
    .min(8, "Temporary password must be at least 8 characters"),
  role: z.enum(["hr", "manager"], {
    error: "Select HR or Manager role",
  }),
});

export type CreateHrUserFormValues = z.infer<typeof createHrUserSchema>;

export const defaultCreateHrUserValues: CreateHrUserFormValues = {
  organizationId: "",
  name: "",
  email: "",
  password: "",
  role: "hr",
};
