import { z } from "zod";

export const employeeSchema = z.object({
  firstName: z.string().min(1),
  lastName: z.string().min(1),
  hourlyRate: z.number().positive(),
});

export const timeEntrySchema = z.object({
  employeeId: z.string(),
  date: z.string(),
  hours: z.number().min(0.25).max(24),
});

export type EmployeeInput = z.infer<
  typeof employeeSchema
>;