export { getWeekStart, getWeekEnd } from "@mini-timesheets/shared/dates";

export function getToday(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function formatDisplayDate(dateString: string, locale: string = "en"): string {
  const parts = dateString.split("-");
  const d = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
  return d.toLocaleDateString(locale === "es" ? "es-ES" : "en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
}

export function formatDisplayWeek(weekStart: string, locale: string = "en"): string {
  const parts = weekStart.split("-");
  const start = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
  const end = new Date(start);
  end.setDate(end.getDate() + 6);

  const l = locale === "es" ? "es-ES" : "en-US";
  const opts: Intl.DateTimeFormatOptions = {
    month: "short",
    day: "numeric",
  };

  return `${start.toLocaleDateString(l, opts)} - ${end.toLocaleDateString(l, opts)}`;
}
