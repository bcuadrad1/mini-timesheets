import { z } from "zod";

export const employeeSchema = z.object({
  firstName: z.string().min(1),
  lastName: z.string().min(1),
  hourlyRate: z.number().positive(),
});

export const timeEntrySchema = z.object({
  employeeId: z.string().min(1),
  date: z.string().refine(
    (value) => {
      const entryDate = new Date(value);
      const today = new Date();

      entryDate.setHours(0, 0, 0, 0);
      today.setHours(0, 0, 0, 0);

      return entryDate <= today;
    },
    {
      message: "Date cannot be in the future",
    }
  ),
  hours: z.number().min(0.25).max(24),
});

export type EmployeeInput = z.infer<
  typeof employeeSchema
>;

export type TimeEntryInput = z.infer<
  typeof timeEntrySchema
>;