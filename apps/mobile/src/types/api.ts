import type { ApprovalStatus, EmployeeStatus } from "@mini-timesheets/shared/types";
import type { EmployeeInput, TimeEntryInput } from "@mini-timesheets/shared/schemas";

export interface ApiEmployee {
  id: string;
  firstName: string;
  lastName: string;
  hourlyRate: number;
  deactivatedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ApiTimeEntry {
  id: string;
  employeeId: string;
  date: string;
  hours: number;
  createdAt: string;
  updatedAt: string;
}

export interface ApiWeeklySummary {
  employeeId: string;
  firstName: string;
  lastName: string;
  hourlyRate: number;
  status: EmployeeStatus;
  approvalStatus: ApprovalStatus | null;
  weekStart: string;
  weekEnd: string;
  totalHours: number;
  regularHours: number;
  overtimeHours: number;
  totalPay: number;
}

export interface ApiError {
  code: string;
  message: string;
}

export interface ApiSuccess {
  success: true;
}

export type CreateEmployeeRequest = EmployeeInput;
export type UpdateEmployeeRequest = EmployeeInput;
export type CreateTimeEntryRequest = TimeEntryInput;
export type UpdateTimeEntryRequest = TimeEntryInput;

export interface ApiApproval {
  id: string;
  employeeId: string;
  weekStart: string;
  status: ApprovalStatus;
}

export interface ApprovalRequest {
  employeeId: string;
  weekStart: string;
}
