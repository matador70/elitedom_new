import { useEffect, useMemo, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ProductCard } from "@/components/store/ProductCard";
import { SocialDock } from "@/components/store/SocialDock";
import { StoreFooter } from "@/components/store/StoreFooter";
import { StoreHeader, type StoreLocale } from "@/components/store/StoreHeader";
import { StoreIcon } from "@/components/store/StoreIcon";
import { fetchRichCatalog } from "@/lib/catalog-api";
import type { Product } from "@/types/store";
import "@/styles/storefront.css";

const content = {
  en: {
    eyebrow: "ELITEDOM / CURATED PERFORMANCE",
    title: <>Upgrade your<br />everyday setup.</>,
    mobileTitle: <>Upgrade your setup.</>,
    intro: "Find computer accessories, gaming gear and PC essentials. Clear prices, useful specifications and availability before you buy.",
    mobileIntro: "Accessories, gaming gear and PC essentials with clear prices.",
    build: "Shop products",
    shop: "View featured product",
    search: "Search products, brands or models",
    categoryTitle: "Shop by category",
    empty: "No products available yet.",
    retry: "Try again",
    imageUnavailable: "Product image unavailable",
    trust: ["Clear availability", "Cash on delivery", "Arabic & English storefront"],
    heroStock: "Local stock",
    heroWarranty: "Local warranty",
    categories: [
      ["Accessories", "/catalog?category=peripherals"],
      ["Gaming", "/catalog?category=gaming"],
      ["Audio", "/catalog?category=audio"],
      ["Computers", "/catalog?category=computers"],
      ["Networking", "/catalog?category=networking"],
      ["Mobile", "/catalog?category=mobile"],
    ],
    curatedEyebrow: "CURATED THIS WEEK",
    curatedTitle: "Featured products",
    mobileCuratedTitle: "Good places to start.",
    mobileCuratedIntro: "The essentials first. Full technical depth stays inside each product.",
    viewAll: "View all hardware",
    outcomeTitle: "Shop by what you want to do.",
    outcomes: [
      ["01", "Gaming hardware", "Compare graphics, processors and displays by the specifications that matter."],
      ["02", "Creator setups", "Discover components, fast storage and displays for production workflows."],
      ["03", "Business hardware", "Build an RFQ for workstations, networking and procurement requirements."],
    ],
    b2bEyebrow: "FOR TEAMS & BUSINESS",
    b2bTitle: "Procure hardware without the spreadsheet chaos.",
    b2bText: "RFQ workflows, bulk pricing, workstations, networking, tracked fulfilment and one accountable partner.",
    b2bCta: "Request a business quote",
    b2bMetric: "for a complete procurement request",
    loading: "Loading live catalogue…",
    unavailable: "Live catalogue is temporarily unavailable. The storefront shell is ready and will reconnect automatically on refresh.",
  },
  ar: {
    eyebrow: "ELITEDOM / أداء مختار بعناية",
    title: <>طوّر تجهيزاتك.<br />واختار بثقة.</>,
    mobileTitle: <>طوّر تجهيزاتك.</>,
    intro: "إكسسوارات الكمبيوتر والجيمينج وقطع الأجهزة. أسعار واضحة ومواصفات مفيدة وحالة توافر قبل الشراء.",
    mobileIntro: "إكسسوارات وجيمينج وقطع كمبيوتر بأسعار واضحة.",
    build: "تسوق المنتجات",
    shop: "شوف المنتج المختار",
    search: "ابحث عن منتج أو ماركة أو موديل",
    categoryTitle: "تسوق حسب القسم",
    empty: "لا توجد منتجات متاحة حاليًا.",
    retry: "حاول تاني",
    imageUnavailable: "صورة المنتج غير متاحة",
    trust: ["حالة توافر واضحة", "الدفع عند الاستلام", "متجر عربي وإنجليزي"],
    heroStock: "مخزون محلي",
    heroWarranty: "ضمان محلي",
    categories: [
      ["الإكسسوارات", "/catalog?category=peripherals"],
      ["الجيمينج", "/catalog?category=gaming"],
      ["الصوتيات", "/catalog?category=audio"],
      ["الكمبيوتر", "/catalog?category=computers"],
      ["الشبكات", "/catalog?category=networking"],
      ["الموبايل", "/catalog?category=mobile"],
    ],
    curatedEyebrow: "مختارات الأسبوع",
    curatedTitle: "منتجات مختارة",
    mobileCuratedTitle: "اختيارات تستاهل تبدأ منها",
    mobileCuratedIntro: "المهم بس في الأول، والتفاصيل الكاملة جوه المنتج.",
    viewAll: "عرض كل المنتجات",
    outcomeTitle: "اختار حسب استخدامك.",
    outcomes: [
      ["01", "هاردوير الألعاب", "قارن كروت الشاشة والمعالجات والشاشات بالمواصفات المهمة فعلًا."],
      ["02", "تجهيز صُنّاع المحتوى", "اكتشف القطع والتخزين السريع والشاشات المناسبة لشغلك."],
      ["03", "هاردوير الشركات", "جهّز طلب عرض سعر لمحطات العمل والشبكات واحتياجات التوريد."],
    ],
    b2bEyebrow: "للفرق والشركات",
    b2bTitle: "جهّز احتياجات شركتك من غير دوشة الجداول.",
    b2bText: "RFQ، تسعير كميات، Workstations وNetworking، مع متابعة توريد واضحة وشريك واحد مسؤول.",
    b2bCta: "اطلب عرض سعر للشركات",
    b2bMetric: "لطلب توريد كامل في مكان واحد",
    loading: "بنحمّل الكتالوج المباشر…",
    unavailable: "الكتالوج المباشر غير متاح مؤقتًا. واجهة المتجر جاهزة وهتحاول الاتصال تاني مع تحديث الصفحة.",
  },
} as const;

function formatEgp(value: number, locale: StoreLocale) {
  return new Intl.NumberFormat(locale === "ar" ? "ar-EG" : "en-EG", { maximumFractionDigits: 2 }).format(value);
}

export function HomePage() {
  const navigate = useNavigate();
  const [retryVersion, setRetryVersion] = useState(0);
  const [locale, setLocale] = useState<StoreLocale>(() => {
    const saved = window.localStorage.getItem("elitedom-locale");
    return saved === "ar" ? "ar" : "en";
  });
  const [products, setProducts] = useState<Product[]>([]);
  const [catalogError, setCatalogError] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    window.localStorage.setItem("elitedom-locale", locale);
    document.documentElement.lang = locale;
    document.documentElement.dir = locale === "ar" ? "rtl" : "ltr";
  }, [locale]);

  useEffect(() => {
    let active = true;
    fetchRichCatalog({ locale, limit: 100 })
      .then((catalog) => {
        if (!active) return;
        setProducts(catalog);
        setCatalogError(false);
      })
      .catch(() => {
        if (!active) return;
        setProducts([]);
        setCatalogError(true);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [locale, retryVersion]);

  function searchProducts(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = String(new FormData(event.currentTarget).get("q") ?? "").trim();
    navigate(value ? `/catalog?q=${encodeURIComponent(value)}` : "/catalog");
  }

  function retryCatalog() {
    setLoading(true);
    setCatalogError(false);
    setRetryVersion((version) => version + 1);
  }

  const copy = content[locale];
  const heroProduct = useMemo(() => {
    const featured = products.filter((product) => product.featured);
    return featured.find((product) => product.stockQty > 0)
      ?? featured.find((product) => product.dropshipEnabled)
      ?? featured[0]
      ?? products.find((product) => product.stockQty > 0)
      ?? products[0];
  }, [products]);
  const curatedProducts = useMemo(() => {
    const featured = products.filter((product) => product.featured && product.id !== heroProduct?.id);
    const fallback = products.filter((product) => product.id !== heroProduct?.id);
    return [...featured, ...fallback.filter((product) => !featured.some((item) => item.id === product.id))].slice(0, 4);
  }, [heroProduct?.id, products]);
  const liveCategories = useMemo(() => {
    const unique = new Map<string, string>();
    products.forEach((product) => {
      if (product.category !== "uncategorized" && !unique.has(product.category)) unique.set(product.category, product.categoryName);
    });
    return unique.size > 0
      ? [...unique.entries()].slice(0, 8).map(([slug, label]) => [label, `/catalog?category=${encodeURIComponent(slug)}`] as const)
      : copy.categories;
  }, [copy.categories, products]);
  const mobileCategories = liveCategories;

  const heroActions = (
    <>
      <Link className="el-primary-button" to="/catalog">
        <span>{copy.build}</span>
        <StoreIcon name="package" size={17} />
      </Link>
      <Link className="el-outline-button" to={heroProduct ? `/products/${encodeURIComponent(heroProduct.id)}` : "/catalog"}>
        <span>{copy.shop}</span>
        <StoreIcon name="arrow" size={17} />
      </Link>
    </>
  );

  return (
    <div className="el-storefront el-commercial-v2" data-locale={locale}>
      <div className="el-storefront__shell">
        <StoreHeader locale={locale} onLocaleChange={setLocale} />

        <main>
          <form className="el-commercial-search" onSubmit={searchProducts} role="search">
            <StoreIcon name="search" size={20} />
            <input aria-label={copy.search} name="q" placeholder={copy.search} type="search" />
            <button type="submit">{locale === "ar" ? "بحث" : "Search"}</button>
          </form>
          <section className="el-hero" id="top">
            <div className="el-hero__copy">
              <p className="el-eyebrow">{copy.eyebrow}</p>
              <h1 className="el-hero__title el-hero__title--desktop">{copy.title}</h1>
              <h1 className="el-hero__title el-hero__title--mobile">{copy.mobileTitle}</h1>
              <p className="el-hero__intro el-hero__intro--desktop">{copy.intro}</p>
              <p className="el-hero__intro el-hero__intro--mobile">{copy.mobileIntro}</p>
              <div className="el-hero__actions el-hero__actions--desktop">{heroActions}</div>
              <div className="el-trust-row el-trust-row--desktop">
                <span><StoreIcon name="check" size={14} />{copy.trust[0]}</span>
                <span><StoreIcon name="payment" size={14} />{copy.trust[1]}</span>
                <span><StoreIcon name="delivery" size={14} />{copy.trust[2]}</span>
              </div>
            </div>

            <div className="el-hero__stage">
              <div className="el-hero__ambient" />
              {heroProduct ? (
                <img
                  alt={heroProduct.name}
                  fetchPriority="high"
                  className="el-hero__product"
                  onError={(event) => {
                    event.currentTarget.hidden = true;
                    event.currentTarget.parentElement?.classList.add("is-media-unavailable");
                  }}
                  src={heroProduct.image}
                />
              ) : (
                <div className="el-hero__media-placeholder" aria-hidden="true" />
              )}
              <span className="el-commercial-hero-fallback">{copy.imageUnavailable}</span>
              <span className="el-hero__spec">
                {heroProduct ? `${heroProduct.name} · ${heroProduct.specs[0]?.value ?? heroProduct.categoryName}` : "CURATED HARDWARE"}
              </span>
              <div className="el-hero__meta">
                <span><i />{heroProduct?.stockQty ? copy.heroStock : heroProduct?.dropshipEnabled ? (locale === "ar" ? "حسب الطلب" : "On request") : (locale === "ar" ? "تحقق من التوافر" : "Check availability")}</span>
                {heroProduct && heroProduct.warrantyMonths > 0 ? <span><i />{heroProduct.warrantyMonths}m {copy.heroWarranty}</span> : null}
              </div>
              {heroProduct ? <Link className="el-hero__commerce" to={`/products/${encodeURIComponent(heroProduct.id)}`}><span><small>{locale === "ar" ? "المنتج المختار" : "Featured product"}</small><strong dir="auto">{heroProduct.name}</strong></span><b dir="ltr">{formatEgp(heroProduct.priceEgp, locale)} EGP</b></Link> : null}
            </div>

            <div className="el-hero__actions el-hero__actions--mobile">{heroActions}</div>
          </section>

          <h2 className="el-commercial-category-title">{copy.categoryTitle}</h2>
          <section aria-label={locale === "ar" ? "فئات المنتجات" : "Product categories"} className="el-category-rail el-category-rail--desktop" id="categories">
            {liveCategories.map(([category, href]) => (
              <Link key={category} to={href}><StoreIcon name="package" size={22} /><span>{category}</span><StoreIcon name="arrow" size={14} /></Link>
            ))}
          </section>

          <section aria-label={locale === "ar" ? "فئات المنتجات على الموبايل" : "Mobile product categories"} className="el-category-rail el-category-rail--mobile">
            {mobileCategories.map(([category, href]) => (
              <Link key={category} to={href}><StoreIcon name="package" size={20} /><span>{category}</span><StoreIcon name="arrow" size={14} /></Link>
            ))}
          </section>

          <section className="el-curated" id="curated">
            <div className="el-section-header">
              <div>
                <p className="el-eyebrow el-curated__desktop-only">{copy.curatedEyebrow}</p>
                <h2 className="el-curated__desktop-only">{copy.curatedTitle}</h2>
                <h2 className="el-curated__mobile-title">{copy.mobileCuratedTitle}</h2>
                <p className="el-curated__mobile-intro">{copy.mobileCuratedIntro}</p>
              </div>
              <Link className="el-curated__desktop-only" to="/catalog">{copy.viewAll} <StoreIcon name="arrow" size={15} /></Link>
            </div>

            {loading ? <div className="el-data-state" role="status">{copy.loading}</div> : null}
            {!loading && catalogError ? <div className="el-data-state el-data-state--warning" role="alert"><p>{copy.unavailable}</p><button className="el-outline-button" onClick={retryCatalog} type="button">{copy.retry}</button></div> : null}
            {!loading && !catalogError && products.length === 0 ? <div className="el-data-state">{copy.empty}</div> : null}
            {!loading && curatedProducts.length > 0 ? (
              <div className="el-product-rail">
                {curatedProducts.map((product) => <ProductCard key={product.id} locale={locale} product={product} />)}
              </div>
            ) : null}
          </section>

          <section className="el-outcomes" id="outcomes">
            <h2>{copy.outcomeTitle}</h2>
            <div className="el-outcome-grid">
              {copy.outcomes.map(([number, title, description]) => (
                <Link className="el-outcome-card" key={number} to={number === "03" ? "/business" : number === "01" ? "/catalog?category=gaming" : "/catalog?category=computers"}>
                  <span className="el-outcome-card__accent" />
                  <span className="el-outcome-card__number">{number}</span>
                  <h3>{title}</h3>
                  <p>{description}</p>
                  <StoreIcon name="arrow" size={18} />
                </Link>
              ))}
            </div>
          </section>

          <section className="el-b2b-editorial">
            <div className="el-b2b-editorial__metric">
              <strong>1 RFQ</strong>
              <span>{copy.b2bMetric}</span>
            </div>
            <div className="el-b2b-editorial__copy">
              <p className="el-eyebrow">{copy.b2bEyebrow}</p>
              <h2>{copy.b2bTitle}</h2>
              <p>{copy.b2bText}</p>
              <Link to="/business">{copy.b2bCta} <StoreIcon name="arrow" size={15} /></Link>
            </div>
          </section>
        </main>

        <SocialDock locale={locale} />
        <StoreFooter locale={locale} />
      </div>
    </div>
  );
}