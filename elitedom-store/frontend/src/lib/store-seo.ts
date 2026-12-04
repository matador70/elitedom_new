import { useEffect } from "react";
import { clientEnv } from "@/lib/env";

export function setStoreSeo(path: string, title?: string, description?: string) {
  const publicPage = path === "/" || path === "/catalog" || /^\/products\/[^/]+$/.test(path);
  document.title = title ? `${title} | ELITEDOM` : "ELITEDOM — Everyday tech";
  const setMeta = (name: string, content: string) => {
    let node = document.querySelector<HTMLMetaElement>(`meta[name="${name}"]`);
    if (!node) {
      node = document.createElement("meta");
      node.name = name;
      document.head.append(node);
    }
    node.content = content;
  };
  setMeta("description", description || "Explore electronics, gaming accessories and everyday technology at ELITEDOM.");
  const indexable = !clientEnv.staticPreview && publicPage && clientEnv.siteUrl.startsWith("https://");
  setMeta("robots", indexable ? "index,follow" : "noindex,nofollow");
  let canonical = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!indexable) { canonical?.remove(); return; }
  if (!canonical) {
    canonical = document.createElement("link");
    canonical.rel = "canonical";
    document.head.append(canonical);
  }
  canonical.href = clientEnv.siteUrl + path;
}

export function useStoreSeo(path: string, title: string, description?: string) {
  useEffect(() => {
    setStoreSeo(path, title, description);
  }, [path, title, description]);
}
