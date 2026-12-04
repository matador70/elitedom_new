import { useLayoutEffect, useState } from "react";
import type { StoreLocale } from "@/components/store/StoreHeader";
const STORAGE_KEY = "elitedom-locale";
export function readStoreLocale(): StoreLocale {
  try { return window.localStorage.getItem(STORAGE_KEY) === "ar" ? "ar" : "en"; }
  catch { return "en"; }
}
export function applyStoreLocale(locale: StoreLocale) {
  document.documentElement.lang = locale;
  document.documentElement.dir = locale === "ar" ? "rtl" : "ltr";
}
export function useStoreLocale() {
  const [locale, setLocale] = useState<StoreLocale>(readStoreLocale);
  useLayoutEffect(() => {
    applyStoreLocale(locale);
    try { window.localStorage.setItem(STORAGE_KEY, locale); } catch { /* Storage unavailable. */ }
  }, [locale]);
  return [locale, setLocale] as const;
}
