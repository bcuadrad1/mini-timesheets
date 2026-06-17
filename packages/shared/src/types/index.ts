export type EmployeeStatus =
  | "ACTIVE"
  | "INACTIVE";

export interface Employee {
  id: string;
  firstName: string;
  lastName: string;
  hourlyRate: number;
  deactivatedAt: Date | null;
}

export interface TimeEntry {
  id: string;
  employeeId: string;
  date: string;
  hours: number;
}

export type ApprovalStatus =
  | "PENDING"
  | "APPROVED"
  | "REJECTED";