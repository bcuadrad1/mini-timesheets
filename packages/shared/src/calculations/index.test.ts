import { describe, it, expect } from "vitest";
import { calculateWeeklySummary } from "./index";

describe("calculateWeeklySummary", () => {
  it("calculates 40 hours correctly", () => {
    const result =
      calculateWeeklySummary(40, 20);

    expect(result.regularHours).toBe(40);
    expect(result.overtimeHours).toBe(0);
    expect(result.totalPay).toBe(800);
  });

  it("calculates overtime correctly", () => {
    const result =
      calculateWeeklySummary(45, 20);

    expect(result.regularHours).toBe(40);
    expect(result.overtimeHours).toBe(5);
    expect(result.totalPay).toBe(950);
  });

  it("supports decimal hours", () => {
    const result =
      calculateWeeklySummary(40.5, 20);

    expect(result.regularHours).toBe(40);
    expect(result.overtimeHours).toBe(0.5);
    expect(result.totalPay).toBe(815);
  });
});