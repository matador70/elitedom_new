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
import editorialSetup from "@/assets/brand/editorial-setup.webp";
import type { Product } from "@/types/store";
import "@/styles/storefront.css";

const departmentOrder = ["keyboards", "mice", "audio", "gaming", "charging", "storage", "hubs", "power"];

function categoryUrl(category: string) {
  return `/catalog?category=${encodeURIComponent(category)}`;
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
    <div className="el-storefront el-glass-home el-v8-home" data-node-id="111:10758">
      <div className="el-storefront__shell">
        <StoreHeader locale={locale} onLocaleChange={setLocale} />
        <main id="store-main" tabIndex={-1} className="el-glass-home__main">
          <section className="el-glass-intro el-v8-hero">
            <div className="el-v8-hero-copy">
              <h1>{ar ? "خلي إعداداتك على ذوقك." : "Make your setup your own."}</h1>
              <p className="el-v8-hero-description">{ar ? "اكتشف إكسسوارات الكمبيوتر للعمل والجيمينج وكل احتياجاتك." : "Explore computer accessories for work, gaming and everything in between."}</p>
              <Link className="el-v8-primary" to="/catalog">{ar ? "تسوق كل المنتجات" : "Shop all products"}</Link>
            </div>
            <img className="el-v8-hero-image" src={editorialSetup} alt="" width="1200" height="675" fetchPriority="high" />
          </section>
          <p className="el-editorial-note">{ar ? "صورة توضيحية" : "Illustrative editorial image"}</p>
          {orderedCategories.length ? (
            <section className="el-glass-departments">
              <div className="el-glass-section-title">
                <h2>{ar ? "تسوق حسب القسم" : "Shop by category"}</h2>
                <Link to="/catalog?filters=1">{ar ? "عرض الكل" : "View all"}</Link>
              </div>
              <div className="el-v8-departments">
                {orderedCategories.map((item) => (
                  <Link key={item.slug} to={categoryUrl(item.slug)}>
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
