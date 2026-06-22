import { Platform } from "react-native";
import type {
  ApiApproval,
  ApiEmployee,
  ApiTimeEntry,
  ApiWeeklySummary,
  ApiError,
  ApiSuccess,
  CreateEmployeeRequest,
  UpdateEmployeeRequest,
  CreateTimeEntryRequest,
  UpdateTimeEntryRequest,
  ApprovalRequest,
} from "../types/api";

const BASE_URL = Platform.OS === "android"
  ? "http://10.0.2.2:3000"
  : "http://localhost:3000";

let currentLocale = "";

export function setApiLocale(locale: string) {
  currentLocale = locale;
}

class ApiClientError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
  ) {
    super(message);
    this.name = "ApiClientError";
  }
}

async function request<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  if (currentLocale) {
    headers["Accept-Language"] = currentLocale;
  }

  const res = await fetch(`${BASE_URL}${path}`, {
    headers,
    ...options,
  });

  const body = await res.json();

  if (!res.ok) {
    const err = body as ApiError;
    throw new ApiClientError(res.status, err.code, err.message);
  }

  return body as T;
}

export const api = {
  employees: {
    list: (showInactive = false) =>
      request<ApiEmployee[]>(
        `/employees?showInactive=${showInactive}`
      ),

    create: (data: CreateEmployeeRequest) =>
      request<ApiEmployee>("/employees", {
        method: "POST",
        body: JSON.stringify(data),
      }),

    update: (id: string, data: UpdateEmployeeRequest) =>
      request<ApiSuccess>(`/employees/${id}`, {
        method: "PUT",
        body: JSON.stringify(data),
      }),

    deactivate: (id: string) =>
      request<ApiSuccess>(`/employees/${id}/deactivate`, {
        method: "PATCH",
      }),

    reactivate: (id: string) =>
      request<ApiSuccess>(`/employees/${id}/reactivate`, {
        method: "PATCH",
      }),
  },

  timeEntries: {
    list: (employeeId?: string) => {
      const query = employeeId ? `?employeeId=${employeeId}` : "";
      return request<ApiTimeEntry[]>(`/time-entries${query}`);
    },

    create: (data: CreateTimeEntryRequest) =>
      request<ApiTimeEntry>("/time-entries", {
        method: "POST",
        body: JSON.stringify(data),
      }),

    update: (id: string, data: UpdateTimeEntryRequest) =>
      request<ApiSuccess>(`/time-entries/${id}`, {
        method: "PUT",
        body: JSON.stringify(data),
      }),

    delete: (id: string) =>
      request<ApiSuccess>(`/time-entries/${id}`, {
        method: "DELETE",
      }),
  },

  weeklySummary: {
    get: (weekStart: string) =>
      request<ApiWeeklySummary[]>(
        `/weekly-summary?weekStart=${weekStart}`,
      ),
  },

  approvals: {
    list: () =>
      request<ApiApproval[]>("/weekly-approvals"),

    approve: (data: ApprovalRequest) =>
      request<ApiSuccess>("/weekly-approvals/approve", {
        method: "POST",
        body: JSON.stringify(data),
      }),

    reject: (data: ApprovalRequest) =>
      request<ApiSuccess>("/weekly-approvals/reject", {
        method: "POST",
        body: JSON.stringify(data),
      }),
  },
};
