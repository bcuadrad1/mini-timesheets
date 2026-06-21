import { en } from "./en";
import { es } from "./es";

export type Translations = typeof en;
export type Locale = "en" | "es";

export const translations: Record<Locale, Translations> = { en, es };

export function getApiErrorMessage(locale: Locale, code: string): string {
  const msgs = translations[locale] as unknown as { api: Record<string, string> };
  return msgs.api[code] ?? code;
}
