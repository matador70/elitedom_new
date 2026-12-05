import { useStoreSeo } from "@/lib/store-seo";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ProductCard } from "@/components/store/ProductCard";
import { StoreFooter } from "@/components/store/StoreFooter";
import { StoreHeader } from "@/components/store/StoreHeader";
import { StoreIcon } from "@/components/store/StoreIcon";
import { useStoreLocale } from "@/hooks/useStoreLocale";
import { useStoreCategories } from "@/hooks/useStoreCategories";
import { fetchRichCatalog } from "@/lib/catalog-api";
import { clientEnv } from "@/lib/env";
import { PREVIEW_PRODUCTS } from "@/lib/preview-catalog";
import type { Product } from "@/types/store";
import "@/styles/storefront.css";

const departmentOrder = ["keyboards", "mice", "audio", "gaming", "charging", "storage", "hubs", "power"];

function categoryUrl(category: string) {
  return `/catalog?category=${encodeURIComponent(category)}`;
}

// Department illustrations are generic navigation symbols, not product photography.
function DepartmentIcon({ slug }: { slug: string }) {
  const shapes: Record<string, React.ReactNode> = {
    keyboards: <><rect x="6" y="13" width="52" height="38" rx="4"/><path d="M13 22h5m4 0h5m4 0h5m4 0h5m4 0h2M13 30h5m4 0h5m4 0h5m4 0h5m4 0h2M13 38h5m4 0h5m4 0h5m4 0h5m4 0h2M20 44h24"/></>,
    mice: <><rect x="15" y="6" width="34" height="52" rx="17"/><path d="M15 28h34M32 6v22"/><rect x="29" y="13" width="6" height="11" rx="3"/></>,
    audio: <><path d="M8 32v-4a24 24 0 0 1 48 0v4"/><rect x="8" y="30" width="13" height="24" rx="5"/><rect x="43" y="30" width="13" height="24" rx="5"/><path d="M21 15c7-5 15-5 22 0"/></>,
    gaming: <><path d="M20 18h24c7 0 10 4 12 11l4 15c2 9-6 13-12 6l-7-8H23l-7 8C10 57 2 53 4 44l4-15c2-7 5-11 12-11Z"/><path d="M17 27v14m-7-7h14"/><circle cx="44" cy="29" r="2"/><circle cx="51" cy="36" r="2"/></>,
    charging: <><rect x="17" y="18" width="30" height="35" rx="5"/><path d="M25 18V7m14 11V7M28 53v5m8-5v5M34 25l-8 11h8l-4 10"/></>,
    storage: <><rect x="9" y="15" width="46" height="34" rx="4"/><path d="M15 41h34M19 21v6m26-6v6M44 45v4M48 45v4"/></>,
    hubs: <><rect x="8" y="19" width="36" height="26" rx="4"/><path d="M44 32h4a9 9 0 0 0 9-9v-4M53 11h8v8h-8zM15 26h8m-8 6h8m-8 6h8M29 26h8m-8 6h8m-8 6h8"/></>,
    power: <><rect x="17" y="8" width="30" height="48" rx="5"/><path d="M27 8V5h10v3M34 20l-8 12h8l-4 12"/><path d="M24 49h2m5 0h2m5 0h2"/></>,
  };
  return <svg aria-hidden="true" viewBox="0 0 64 64" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">{shapes[slug] ?? <><rect x="10" y="10" width="44" height="44" rx="5"/><path d="M10 24h44M24 24v30"/></>}</svg>;
}

export function HomePage() {
  const [locale, setLocale] = useStoreLocale();
  const categories = useStoreCategories(locale);
  const [products, setProducts] = useState<Product[]>(() => clientEnv.staticPreview ? PREVIEW_PRODUCTS.slice(0, 8) : []);
  const [status, setStatus] = useState(clientEnv.staticPreview ? "ready" : "loading");
  const [retry, setRetry] = useState(0);
  const ar = locale === "ar";
  useStoreSeo("/", ar ? "إكسسوارات الكمبيوتر والجيمينج" : "Computer & gaming accessories");
  useEffect(() => {
    if (clientEnv.staticPreview) return;
    let active = true;
    fetchRichCatalog({ locale, limit: 8 })
      .then((items) => {
        if (active) {
          setProducts(items);
          setStatus("ready");
        }
      })
      .catch(() => {
        if (active) setStatus("error");
      });
    return () => { active = false; };
  }, [locale, retry]);
  const orderedCategories = [...categories].sort((a, b) => {
    const rank = (slug: string) => {
      const index = departmentOrder.indexOf(slug);
      return index === -1 ? departmentOrder.length : index;
    };
    return rank(a.slug) - rank(b.slug);
  }).slice(0, 8);
  const orderedProducts = [...products].sort((a, b) => Number(Boolean(b.featured)) - Number(Boolean(a.featured)));

  return (
    <div className="el-storefront el-glass-home el-v8-home" data-node-id="89:6628">
      <div className="el-storefront__shell">
        <StoreHeader locale={locale} onLocaleChange={setLocale} />
        <main id="store-main" tabIndex={-1} className="el-glass-home__main">
          <section className="el-glass-intro el-v8-hero">
            <div className="el-v8-hero-copy">
              <h1>{ar ? "إكسسوارات الكمبيوتر والجيمينج" : "Computer & gaming accessories"}</h1>
              <p className="el-v8-hero-description">{ar ? "كيبوردات، ماوسات، سماعات ومستلزمات الكمبيوتر." : "Keyboards, mice, audio and essentials for your setup."}</p>
            </div>
            <Link className="el-v8-primary" to="/catalog">{ar ? "تسوق كل المنتجات" : "Shop all products"} <span aria-hidden="true">{ar ? "←" : "→"}</span></Link>
          </section>
          {orderedCategories.length ? (
            <section className="el-glass-departments">
              <div className="el-glass-section-title">
                <h2>{ar ? "تسوق حسب القسم" : "Browse by department"}</h2>
                <Link to="/catalog?filters=1">{ar ? "كل الأقسام" : "All departments"}</Link>
              </div>
              <div className="el-v8-departments">
                {orderedCategories.map((item) => (
                  <Link key={item.slug} to={categoryUrl(item.slug)}>
                    <DepartmentIcon slug={item.slug} />
                    <span>{item.name}</span>
                  </Link>
                ))}
              </div>
            </section>
          ) : null}
          <section id="featured-products">
            <div className="el-glass-section-title">
              <h2>{ar ? "تصفح المنتجات" : "Explore products"}</h2>
              <Link to="/catalog">{ar ? "عرض الكل" : "View all"}</Link>
            </div>
            {status === "loading" ? (
              <p role="status">{ar ? "جارٍ تحميل المنتجات…" : "Loading products…"}</p>
            ) : status === "error" ? (
              <div role="alert">
                <p>{ar ? "تعذر تحميل المنتجات" : "Could not load products."}</p>
                <button className="el-v8-tertiary" type="button" onClick={() => { setStatus("loading"); setRetry((value) => value + 1); }}>{ar ? "حاول مجددًا" : "Retry"}</button>
              </div>
            ) : products.length ? (
              <div className="el-glass-products">
                {orderedProducts.map((product) => (
                  <ProductCard key={product.id} product={product} locale={locale} />
                ))}
              </div>
            ) : <p>{ar ? "لا توجد منتجات متاحة حاليًا" : "No products available yet."}</p>}
          </section>
          <div className="el-retail-service" aria-label={ar ? "معلومات المتجر" : "Store information"}>
            <Link to="/information/delivery"><StoreIcon name="delivery" size={22}/><span>{ar ? "الشحن والضمان" : "Delivery & warranty"}</span><span aria-hidden="true">{ar ? "←" : "→"}</span></Link>
            <Link to="/information/returns"><StoreIcon name="returns" size={22}/><span>{ar ? "سياسة الاسترجاع" : "Returns policy"}</span><span aria-hidden="true">{ar ? "←" : "→"}</span></Link>
            <Link to="/information/support"><StoreIcon name="mail" size={22}/><span>{ar ? "خدمة العملاء" : "Customer support"}</span><span aria-hidden="true">{ar ? "←" : "→"}</span></Link>
          </div>
        </main>
        <StoreFooter locale={locale} />
      </div>
    </div>
  );
}
