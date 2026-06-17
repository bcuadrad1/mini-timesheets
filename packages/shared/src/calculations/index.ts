export interface WeeklySummary {
  totalHours: number;
  regularHours: number;
  overtimeHours: number;
  totalPay: number;
}

export function calculateWeeklySummary(
  totalHours: number,
  hourlyRate: number
): WeeklySummary {
  const regularHours =
    Math.min(totalHours, 40);

  const overtimeHours =
    Math.max(totalHours - 40, 0);

  const totalPay =
    regularHours * hourlyRate +
    overtimeHours * hourlyRate * 1.5;

  return {
    totalHours,
    regularHours,
    overtimeHours,
    totalPay,
  };
}