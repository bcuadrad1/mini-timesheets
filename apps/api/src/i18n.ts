import type { Context } from "hono";
import type { ContentfulStatusCode } from "hono/utils/http-status";
import { getApiErrorMessage, type Locale } from "@mini-timesheets/shared/i18n";

function getLocale(c: Context): Locale {
  const acceptLanguage = c.req.header("accept-language");
  if (acceptLanguage?.startsWith("es")) return "es";
  return "en";
}

export function apiError(c: Context, code: string, status: ContentfulStatusCode) {
  const locale = getLocale(c);
  return c.json({ code, message: getApiErrorMessage(locale, code) }, status);
}
