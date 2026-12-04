import { useEffect, useState } from "react";
import { fetchRichCategories } from "@/lib/catalog-api";
import { clientEnv } from "@/lib/env";
import { previewCategories } from "@/lib/preview-catalog";
import type { StoreLocale } from "@/components/store/StoreHeader";
import type { Category } from "@/types/store";
export function useStoreCategories(locale: StoreLocale) {
  const [categories, setCategories] = useState<Category[]>([]);
  useEffect(() => {
    if (clientEnv.staticPreview) return;
    let active = true;
    fetchRichCategories(locale)
      .then((items) => {
        if (active) setCategories(items);
      })
      .catch(() => {
        if (active) setCategories([]);
      });
    return () => {
      active = false;
    };
  }, [locale]);
  return clientEnv.staticPreview ? previewCategories(locale) : categories;
}
