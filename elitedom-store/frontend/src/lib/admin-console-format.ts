export function errorStatus(reason: unknown) {
  return typeof reason === "object" && reason && "status" in reason
    ? Number((reason as { status?: number }).status)
    : 0;
}

export function message(reason: unknown) {
  return reason instanceof Error ? reason.message : "The operation could not be completed.";
}

export function money(value: string | number, locale: "en" | "ar") {
  return new Intl.NumberFormat(locale === "ar" ? "ar-EG" : "en-EG", { maximumFractionDigits: 0 }).format(Number(value) || 0);
}

export function number(value: number, locale: "en" | "ar") {
  return new Intl.NumberFormat(locale === "ar" ? "ar-EG" : "en-EG").format(value);
}

export function shortDate(value: string, locale: "en" | "ar") {
  const date = new Date(`${value}T12:00:00Z`);
  return new Intl.DateTimeFormat(locale === "ar" ? "ar-EG" : "en-GB", { day: "2-digit", month: "short" }).format(date);
}

export function dateTime(value: string, locale: "en" | "ar") {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? value
    : new Intl.DateTimeFormat(locale === "ar" ? "ar-EG" : "en-GB", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" }).format(date);
}

export function humanize(value: string) {
  return value.replaceAll("_", " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
}
