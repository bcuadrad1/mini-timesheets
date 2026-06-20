import { describe, expect, it } from "vitest";
import { calculateWeeklySummary } from "./index";

describe("calculateWeeklySummary", () => {
  it("calculates exactly 40 hours without overtime", () => {
    expect(calculateWeeklySummary(40, 20)).toEqual({
      totalHours: 40,
      regularHours: 40,
      overtimeHours: 0,
      totalPay: 800,
    });
  });

  it("calculates overtime after 40 hours", () => {
    expect(calculateWeeklySummary(45, 20)).toEqual({
      totalHours: 45,
      regularHours: 40,
      overtimeHours: 5,
      totalPay: 950,
    });
  });

  it("calculates decimal hours correctly", () => {
    expect(calculateWeeklySummary(42.5, 22.5)).toEqual({
      totalHours: 42.5,
      regularHours: 40,
      overtimeHours: 2.5,
      totalPay: 984.375,
    });
  });

  it("calculates under 40 hours without overtime", () => {
    expect(calculateWeeklySummary(32, 18)).toEqual({
      totalHours: 32,
      regularHours: 32,
      overtimeHours: 0,
      totalPay: 576,
    });
  });
});