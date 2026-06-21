import { en } from "./en";
import { es } from "./es";

export type Translations = typeof en;
export type Locale = "en" | "es";

export const translations: Record<Locale, Translations> = { en, es };
