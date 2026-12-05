import { useStoreSeo } from "@/lib/store-seo";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ProductCard } from "@/components/store/ProductCard";
import { ProductMedia } from "@/components/store/ProductMedia";
import { StoreFooter } from "@/components/store/StoreFooter";
import { StoreHeader, type StoreLocale } from "@/components/store/StoreHeader";
import { StoreIcon } from "@/components/store/StoreIcon";
import { useStoreLocale } from "@/hooks/useStoreLocale";
import { useStoreCategories } from "@/hooks/useStoreCategories";
import { fetchRichCatalog } from "@/lib/catalog-api";
import { clientEnv } from "@/lib/env";
import { PREVIEW_PRODUCTS } from "@/lib/preview-catalog";
import type { Product } from "@/types/store";
import "@/styles/storefront.css";

const departmentOrder = ["keyboards", "mice", "audio", "gaming", "charging", "storage"];

function categoryUrl(category: string) {
  return `/catalog?category=${encodeURIComponent(category)}`;
}

function ProductShowcase({ products, locale }: { products: Product[]; locale: StoreLocale }) {
  const ar = locale === "ar";
  // Use the actual catalog rather than promoting hardcoded SKUs in production.
  const spotlight = [
    products.find((product) => product.category === "keyboards" && product.image),
    products.find((product) => product.category === "audio" && product.image),
    ...products.filter((product) => product.image),
  ].filter((product): product is Product => Boolean(product));
  const unique = spotlight.filter((product, index) => spotlight.findIndex((item) => item.id === product.id) === index).slice(0, 2);
  if (!unique.length) return (
    <div className="el-v8-showcase-empty">
      <StoreIcon name="package" size={44} />
      <span>{ar ? "استكشف الأقسام والمنتجات" : "Explore departments and products"}</span>
    </div>
  );
  return (
    <div className="el-v8-showcase">
      {unique.map((product) => (
        <Link key={product.id} className="el-v8-showcase-item" to={`/products/${encodeURIComponent(product.id)}`} aria-label={product.name}>
          <ProductMedia src={product.image} alt={product.name} locale={locale} eager />
          <div className="el-v8-showcase-caption">
            <strong dir="auto">{product.name}</strong>
            <span dir="auto">{product.brand}</span>
          </div>
        </Link>
      ))}
    </div>
  );
}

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
    return () => { active = false; };
  }, [locale, retry]);
  const orderedCategories = [...categories].sort((a, b) => {
    const rank = (slug: string) => {
      const index = departmentOrder.indexOf(slug);
      return index === -1 ? departmentOrder.length : index;
    };
    return rank(a.slug) - rank(b.slug);
  }).slice(0, 6);
  const orderedProducts = [...products].sort((a, b) => Number(Boolean(b.featured)) - Number(Boolean(a.featured)));
  const categoryLink = (slug: string) => categories.some((category) => category.slug === slug) ? categoryUrl(slug) : "/catalog";

  return (
    <div className="el-storefront el-glass-home el-v8-home" data-node-id="89:6628">
      <div className="el-storefront__shell">
        <StoreHeader locale={locale} onLocaleChange={setLocale} />
        <main id="store-main" tabIndex={-1} className="el-glass-home__main">
          <section className="el-glass-intro el-v8-hero">
            <div className="el-v8-hero-copy">
              <p className="el-v8-eyebrow">{ar ? "اختيارات تقنية لكل يوم" : "The everyday tech edit"}</p>
              <h1>{ar ? <>أجهزتك.<br />يومك بشكل أفضل.</> : <>Good gear.<br />Better every day.</>}</h1>
              <p className="el-v8-hero-description">{ar ? "كل اللي محتاجه لمكتبك وشغلك." : "Build your desk around the things you actually use."}</p>
            </div>
            <ProductShowcase products={products} locale={locale} />
            <div className="el-v8-hero-actions">
              <Link className="el-v8-primary" to="/catalog">{ar ? "استكشف المنتجات" : "Explore products"}</Link>
              <Link className="el-v8-secondary" to="/catalog?filters=1">{ar ? "كل الأقسام" : "Browse categories"} <span aria-hidden="true">{ar ? "←" : "→"}</span></Link>
            </div>
          </section>
          <div className="el-glass-reassurance">
            <span><StoreIcon name="delivery" size={18} />{ar ? "تفاصيل الشحن عند إتمام الطلب" : "Delivery calculated at checkout"}</span>
            <span><StoreIcon name="shield" size={18} />{ar ? "الضمان حسب المنتج" : "Product-specific warranty"}</span>
          </div>
          {orderedCategories.length ? (
            <section className="el-glass-departments">
              <div className="el-glass-section-title">
                <h2>{ar ? "تسوق حسب القسم" : "Browse by department"}</h2>
                <Link to="/catalog?filters=1">{ar ? "كل الأقسام" : "All departments"}</Link>
              </div>
              <div className="el-v8-departments">
                {orderedCategories.map((item) => (
                  <Link key={item.slug} to={categoryUrl(item.slug)}>
                    <ProductMedia src={item.image} alt={item.name} locale={locale} />
                    <span>{item.name}</span>
                  </Link>
                ))}
              </div>
            </section>
          ) : null}
          <section id="featured-products">
            <div className="el-glass-section-title">
              <h2>{ar ? "اختيارات مميزة" : "Featured products"}</h2>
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
                {orderedProducts.slice(0, 4).map((product) => (
                  <ProductCard key={product.id} product={product} locale={locale} />
                ))}
              </div>
            ) : <p>{ar ? "لا توجد منتجات متاحة حاليًا" : "No products available yet."}</p>}
          </section>
          <section className="el-v8-editorial" aria-label={ar ? "تسوق حسب احتياجك" : "Shop by need"}>
            <article>
              <span>{ar ? "مستلزمات المكتب" : "Desk essentials"}</span>
              <h2>{ar ? "مستلزمات المكتب والجيمينج" : "Everything for your workspace."}</h2>
              <p>{ar ? "كيبوردات، ماوسات وسماعات" : "Small upgrades for a better day."}</p>
              <Link className="el-v8-tertiary" to={categoryLink("keyboards")}>{ar ? "تصفح" : "Shop keyboards"}</Link>
            </article>
            <article>
              <span>{ar ? "الشحن والتخزين" : "Charging & storage"}</span>
              <h2>{ar ? "طاقة وتخزين ليومك" : "Power up. Store more."}</h2>
              <p>{ar ? "حلول عملية للجامعة والشغل" : "Browse chargers, power banks and storage."}</p>
              <Link className="el-v8-tertiary" to={categoryLink("charging")}>{ar ? "تصفح" : "Browse charging"}</Link>
            </article>
          </section>
          <section>
            <div className="el-glass-section-title">
              <h2>{ar ? "اختار التقنية المناسبة" : "Find what you need, faster"}</h2>
              <Link to="/catalog?filters=1">{ar ? "اكتشف" : "Explore"}</Link>
            </div>
            <div className="el-v8-guide">
              <Link to="/catalog?filters=1">
                <span>{ar ? "تسوق بسهولة" : "Discover"}</span>
                <h3>{ar ? "اختار حسب استخدامك" : "Shop by what matters."}</h3>
                <p>{ar ? "استخدم التصنيفات والفلاتر للوصول للمنتج المناسب." : "Find gaming gear, desk essentials, charging and storage using catalog filters."}</p>
              </Link>
              <Link to="/information/delivery">
                <span>{ar ? "معلومات واضحة" : "Decide"}</span>
                <h3>{ar ? "اعرف التفاصيل قبل ما تشتري" : "Know before you buy."}</h3>
                <p>{ar ? "راجع تفاصيل الشحن والضمان قبل الطلب." : "Review delivery and warranty information before placing an order."}</p>
              </Link>
            </div>
          </section>
          {status === "ready" && orderedProducts.length > 4 ? (
            <section>
              <div className="el-glass-section-title">
                <h2>{ar ? "اكتشف منتجات أكثر" : "More to explore"}</h2>
                <Link to="/catalog">{ar ? "عرض الكل" : "View all"}</Link>
              </div>
              <div className="el-glass-products">
                {orderedProducts.slice(4, 8).map((product) => <ProductCard key={product.id} product={product} locale={locale} />)}
              </div>
            </section>
          ) : null}
        </main>
        <StoreFooter locale={locale} />
      </div>
    </div>
  );
}
