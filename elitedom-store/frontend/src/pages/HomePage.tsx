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
export function HomePage() {
  const [locale, setLocale] = useStoreLocale();
  const categories = useStoreCategories(locale);
  const [products, setProducts] = useState<Product[]>(() => clientEnv.staticPreview ? PREVIEW_PRODUCTS.slice(0, 8) : []);
  const [status, setStatus] = useState(clientEnv.staticPreview ? "ready" : "loading");
  const [retry, setRetry] = useState(0);
  const ar = locale === "ar";
  useStoreSeo("/", ar ? "كل احتياجاتك التقنية" : "Everyday technology");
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
    return () => {
      active = false;
    };
  }, [locale, retry]);
  return (
    <div className="el-storefront el-glass-home" data-node-id="45:2972">
      <div className="el-storefront__shell">
        <StoreHeader locale={locale} onLocaleChange={setLocale} />
        <main id="store-main" tabIndex={-1} className="el-glass-home__main">
          <section className="el-glass-intro">
            <h1>{ar ? "كل احتياجاتك التقنية" : "Find your everyday tech"}</h1>
            <p>
              {ar
                ? "إكسسوارات، جيمينج، صوتيات وشواحن."
                : "Accessories, gaming, audio and charging — all in one store."}
            </p>
          </section>
          {categories.length ? (
            <section className="el-glass-departments">
              <div className="el-glass-section-title">
                <h2>{ar ? "تسوق حسب القسم" : "Shop by department"}</h2>
                <Link to="/catalog">
                  {ar ? "كل الأقسام" : "All departments"}
                </Link>
              </div>
              <div>
                {categories.map((item) => (
                  <Link
                    key={item.slug}
                    to={`/catalog?category=${encodeURIComponent(item.slug)}`}
                  >
                    {item.name}
                  </Link>
                ))}
              </div>
            </section>
          ) : null}
          <section>
            <div className="el-glass-section-title">
              <h2>{ar ? "منتجات مختارة" : "Featured products"}</h2>
              <Link to="/catalog">{ar ? "عرض الكل" : "View all"}</Link>
            </div>
            {status === "loading" ? (
              <p role="status">
                {ar ? "جارٍ تحميل المنتجات…" : "Loading products…"}
              </p>
            ) : status === "error" ? (
              <div role="alert">
                <p>{ar ? "تعذر تحميل المنتجات" : "Could not load products."}</p>
                <button
                  type="button"
                  onClick={() => {
                    setStatus("loading");
                    setRetry((value) => value + 1);
                  }}
                >
                  {ar ? "حاول مجددًا" : "Retry"}
                </button>
              </div>
            ) : products.length ? (
              <div className="el-glass-products">
                {products.map((product) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    locale={locale}
                  />
                ))}
              </div>
            ) : (
              <p>
                {ar
                  ? "لا توجد منتجات متاحة حاليًا"
                  : "No products available yet."}
              </p>
            )}
          </section>
          <div className="el-glass-reassurance">
            <span>
              <StoreIcon name="cash" size={18} />
              {ar ? "الدفع عند الاستلام" : "Cash on delivery"}
            </span>
            <span>
              <StoreIcon name="shield" size={18} />
              {ar ? "ضمان حسب المنتج" : "Warranty by product"}
            </span>
          </div>
        </main>
        <StoreFooter locale={locale} />
      </div>
    </div>
  );
}
