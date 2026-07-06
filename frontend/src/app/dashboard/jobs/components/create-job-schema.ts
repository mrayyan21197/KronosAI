import { z } from "zod";

export const DURATION_OPTIONS = [15, 30, 45, 60] as const;

export const createJobSchema = z.object({
  title: z.string().min(1, "Title is required"),
  description: z.string().min(1, "Description is required"),
  requirements: z.string().min(1, "Requirements are required"),
  durationInDays: z.union([
    z.literal(15),
    z.literal(30),
    z.literal(45),
    z.literal(60),
  ]),
  assignedInterviewerEmail: z
    .string()
    .email("Assigned interviewer email must be valid"),
});

export type CreateJobFormValues = z.infer<typeof createJobSchema>;

export const defaultCreateJobValues: CreateJobFormValues = {
  title: "",
  description: "",
  requirements: "",
  durationInDays: 30,
  assignedInterviewerEmail: "",
};
