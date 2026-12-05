import { useStoreSeo } from "@/lib/store-seo";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { CommerceCollectionState } from "@/components/store/CommerceCollectionState";
import { DrawerClose, GlassDrawer } from "@/components/store/GlassDrawer";
import { ProductCard } from "@/components/store/ProductCard";
import { StoreFooter } from "@/components/store/StoreFooter";
import { StoreHeader } from "@/components/store/StoreHeader";
import { useStoreLocale } from "@/hooks/useStoreLocale";
import { useStoreCategories } from "@/hooks/useStoreCategories";
import { clientEnv } from "@/lib/env";
import {
  fetchRichCatalogPage,
  filterLocalCatalog,
  type CatalogPageResult,
} from "@/lib/catalog-api";
import type { Product } from "@/types/store";
import { addRemoteCartItem } from "@/lib/api";
import { restoreSession } from "@/lib/auth-session";
import { getGuestCartSessionId } from "@/lib/guest-cart";
import { changePreviewCart, readPreviewCart } from "@/lib/preview-cart";
import { StoreIcon } from "@/components/store/StoreIcon";
import { ProductMedia } from "@/components/store/ProductMedia";
import { normalizeSearchQuery } from "@/lib/search-ux";
import { ProductComparison } from "@/components/store/ProductComparison";
const PAGE_SIZE = 12;
export function CatalogPage() {
  const [locale, setLocale] = useStoreLocale();
  const [params, setParams] = useSearchParams();
  const categories = useStoreCategories(locale);
  const [state, setState] = useState<{
    status: "loading" | "ready" | "error";
    result?: CatalogPageResult;
    requestKey?: string;
  }>({ status: "loading" });
  const [compared, setCompared] = useState<Product[]>([]);
  const [compareOpen, setCompareOpen] = useState(false);
  const [added, setAdded] = useState<Product | null>(null);
  const [adding, setAdding] = useState<string | null>(null);
  const [addError, setAddError] = useState<string | null>(null);
  const addLock = useRef(false);
  const addTrigger = useRef<HTMLButtonElement>(null);
  async function quickAdd(product: Product, button: HTMLButtonElement) {
    if (addLock.current) return;
    addLock.current = true; addTrigger.current = button; setAdding(product.id); setAddError(null);
    try {
      if (clientEnv.staticPreview) {
        const quantity = readPreviewCart().find(item => item.product.id === product.id)?.quantity ?? 0;
        if (quantity >= 100) throw new Error("Preview quantity limit");
        changePreviewCart(product.id, quantity + 1);
      } else {
        const session = await restoreSession();
        await addRemoteCartItem({ productId: product.id, quantity: 1 }, session ? undefined : getGuestCartSessionId(), session ?? undefined);
      }
      window.dispatchEvent(new CustomEvent("elitedom:cart-updated"));
      setAdded(product);
    } catch { setAddError(product.id); } finally { addLock.current = false; setAdding(null); }
  }
  const [retry, setRetry] = useState(0);
  const [filterError, setFilterError] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const drawerOpen = filtersOpen || params.get("filters") === "1";
  const trigger = useRef<HTMLButtonElement>(null);
  const ar = locale === "ar";
  useStoreSeo("/catalog", ar ? "كل المنتجات" : "All products");
  const query = params.get("q") ?? "";
  const searchQuery = normalizeSearchQuery(query);
  const category = params.get("category") ?? "";
  const rawPage = Number(params.get("page"));
  const page = Number.isSafeInteger(rawPage) && rawPage > 0 ? rawPage : 1;
  const sort =
    clientEnv.staticPreview ? "featured" : params.get("sort") === "price-asc"
      ? "price-asc"
      : params.get("sort") === "price-desc"
        ? "price-desc"
        : "featured";
  const brand = params.get("brand") ?? "";
  const availability =
    !clientEnv.staticPreview && params.get("availability") === "in_stock"
      ? "in_stock"
      : !clientEnv.staticPreview && params.get("availability") === "on_request"
        ? "on_request"
        : undefined;
  const numberParam = (key: string) => {
    const value = params.get(key);
    return value !== null &&
      value !== "" &&
      Number.isFinite(Number(value)) &&
      Number(value) >= 0
      ? Number(value)
      : undefined;
  };
  const minPrice = clientEnv.staticPreview ? undefined : numberParam("min");
  const maxPrice = clientEnv.staticPreview ? undefined : numberParam("max");
  const requestKey = JSON.stringify([
    locale,
    query,
    category,
    page,
    sort,
    brand,
    availability,
    minPrice,
    maxPrice,
  ]);
  useEffect(() => {
    if (clientEnv.staticPreview) return;
    let active = true;
    fetchRichCatalogPage({
      locale,
      query: searchQuery,
      category,
      page,
      limit: PAGE_SIZE,
      sort,
      brand,
      availability,
      minPrice,
      maxPrice,
    })
      .then((result) => {
        if (active) setState({ status: "ready", result, requestKey });
      })
      .catch(() => {
        if (active) setState({ status: "error", requestKey });
      });
    return () => {
      active = false;
    };
  }, [
    locale,
    searchQuery,
    category,
    page,
    sort,
    brand,
    availability,
    minPrice,
    maxPrice,
    retry,
    requestKey,
  ]);
  function update(key: string, value: string) {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    if (key !== "page") next.delete("page");
    setParams(next);
  }
  function closeFilters() {
    setFilterError(false);
    setFiltersOpen(false);
    if (params.has("filters")) {
      const next = new URLSearchParams(params);
      next.delete("filters");
      setParams(next, { replace: true });
    }
  }
  function resetFilters() {
    setParams(query ? { q: query } : {});
  }
  function filter(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    const min = String(values.get("min") ?? "");
    const max = String(values.get("max") ?? "");
    if (min && max && Number(min) > Number(max)) {
      setFilterError(true);
      return;
    }
    setFilterError(false);
    const next = new URLSearchParams(params);
    for (const key of ["category", "brand", "min", "max", "availability"]) {
      const value = String(values.get(key) ?? "").trim();
      if (value) next.set(key, value);
      else next.delete(key);
    }
    next.delete("page");
    next.delete("filters");
    setParams(next);
    setFiltersOpen(false);
  }
  const currentState = clientEnv.staticPreview
    ? { status: "ready", result: filterLocalCatalog({ locale, query: searchQuery, category, page, limit: PAGE_SIZE, sort, brand }) }
    : state.requestKey === requestKey
      ? state
      : { status: "loading", result: undefined };
  const total = currentState.result?.totalCount ?? 0;
  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const visibleProducts = currentState.result?.products ?? [];
  const filters = (
    <form className="el-glass-filters" key={requestKey} onSubmit={filter}>
      <label>
        {ar ? "القسم" : "Category"}
        <select name="category" defaultValue={category}>
          <option value="">{ar ? "كل المنتجات" : "All products"}</option>
          {categories.map((item) => (
            <option key={item.slug} value={item.slug}>
              {item.name}
            </option>
          ))}
        </select>
      </label>
      <label>
        {ar ? "الماركة" : "Brand"}
        <input name="brand" defaultValue={brand} />
      </label>
      {clientEnv.staticPreview ? (
        <p>{ar ? "السعر والتوفر غير مؤكدين في المعاينة." : "Price and availability are not confirmed in this preview."}</p>
      ) : (<>
      <label>
        {ar ? "أقل سعر بالجنيه" : "Minimum price (EGP)"}
        <input
          name="min"
          type="number"
          min="0"
          step="0.01"
          defaultValue={minPrice}
        />
      </label>
      <label>
        {ar ? "أعلى سعر بالجنيه" : "Maximum price (EGP)"}
        <input
          name="max"
          type="number"
          min="0"
          step="0.01"
          defaultValue={maxPrice}
        />
      </label>
      <label>
        {ar ? "التوفر" : "Availability"}
        <select name="availability" defaultValue={availability ?? ""}>
          <option value="">{ar ? "الكل" : "All"}</option>
          <option value="in_stock">{ar ? "متوفر" : "In stock"}</option>
          <option value="on_request">{ar ? "حسب الطلب" : "On request"}</option>
        </select>
      </label>
      </>)}
      {filterError ? <p role="alert">{ar ? "أقل سعر يجب ألا يتجاوز أعلى سعر." : "Minimum price must not exceed maximum price."}</p> : null}
      <button type="submit">{ar ? "تطبيق" : "Apply filters"}</button>
      <button
        type="button"
        onClick={() => {
          resetFilters();
          setFilterError(false);
          setFiltersOpen(false);
        }}
      >
        {ar ? "مسح الفلاتر" : "Clear filters"}
      </button>
    </form>
  );
  return (
    <div className="el-v51-page">
      <div className="el-storefront__shell">
        <StoreHeader locale={locale} onLocaleChange={next => { setCompared([]); setCompareOpen(false); setLocale(next); }} />
        <main id="store-main" tabIndex={-1} className="el-glass-catalog">
          <section className="el-v51-catalog-intro">
            <h1>
              {query
                ? `${ar ? "نتائج البحث عن" : "Results for"} “${query}”`
                : ar
                  ? "كل المنتجات"
                  : "All products"}
            </h1>
            <p>
              {ar
                ? "تصفح الكتالوج واختر ما يناسبك."
                : "Browse our catalogue and find what you need."}
            </p>
          </section>
          {compared.length > 0 ? <section className="el-ux-compare-bar" aria-label={ar ? "المقارنة" : "Comparison"}>
            <div role="status">{compared.length}/3 {ar ? "منتجات للمقارنة" : "products selected"} · {ar ? "يفضل من نفس القسم" : "Same category recommended"}</div>
            <div className="el-ux-selected">{compared.map(product => <button type="button" className="el-ux-secondary" key={product.id} onClick={() => setCompared(items => items.filter(item => item.id !== product.id))}>{product.name} ×</button>)}</div>
            <button type="button" className="el-ux-primary" disabled={compared.length < 2} onClick={() => setCompareOpen(value => !value)}>{compareOpen ? (ar ? "إخفاء المقارنة" : "Hide comparison") : (ar ? "عرض المقارنة" : "Compare products")}</button>
            <button type="button" className="el-ux-secondary" onClick={() => {setCompared([]); setCompareOpen(false);}}>{ar ? "مسح" : "Clear"}</button>
          </section> : null}
          {compareOpen && compared.length >= 2 ? <ProductComparison products={compared} locale={locale} /> : null}
          <div className="el-catalog-body">
            <aside className="el-catalog-sidebar" aria-label={ar ? "الفلاتر" : "Filters"}>
              <h2>{ar ? "الفلاتر" : "Filters"}</h2>
              {!drawerOpen ? filters : null}
            </aside>
            <div className="el-catalog-results">
          <div className="el-v51-catalog-toolbar">
            <button
              ref={trigger}
              className="el-glass-control el-catalog-filter-trigger"
              aria-expanded={drawerOpen}
              aria-controls={drawerOpen ? "catalog-filters" : undefined}
              onClick={() => setFiltersOpen(true)}
              type="button"
            >
              <StoreIcon name="filter" size={18} />{ar ? "الفلاتر" : "Filter"}
            </button>
            <span role="status">
              {total} {ar ? "منتج" : "products"}
            </span>
            <label>
              {ar ? "الترتيب" : "Sort"}
              <select
                aria-label={ar ? "ترتيب المنتجات" : "Sort products"}
                value={sort}
                onChange={(event) => update("sort", event.target.value)}
              >
                <option value="featured">{ar ? "مختارة" : "Featured"}</option>
                <option value="price-asc" disabled={clientEnv.staticPreview}>
                  {ar ? "السعر من الأقل" : "Price: low to high"}
                </option>
                <option value="price-desc" disabled={clientEnv.staticPreview}>
                  {ar ? "السعر من الأعلى" : "Price: high to low"}
                </option>
              </select>
            </label>
          </div>
          {Array.from(params).filter(
            ([key]) => ["category", "brand", "min", "max", "availability"].includes(key),
          ).length ? (
            <div className="el-glass-active-filters">
              {Array.from(params)
                .filter(
                  ([key]) => ["category", "brand", "min", "max", "availability"].includes(key),
                )
                .map(([key, value]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => update(key, "")}
                  >
                    {key === "category" ? categories.find(item => item.slug === value)?.name ?? value : key === "availability" ? (value === "in_stock" ? (ar ? "متوفر" : "In stock") : (ar ? "حسب الطلب" : "On request")) : key === "min" || key === "max" ? `${key === "min" ? (ar ? "من" : "From") : (ar ? "إلى" : "Up to")} ${value} EGP` : value} ×
                  </button>
                ))}
              <button type="button" onClick={resetFilters}>{ar ? "مسح الكل" : "Clear all"}</button>
            </div>
          ) : null}
          {currentState.status === "loading" ? (
            <CommerceCollectionState locale={locale} state="loading" />
          ) : currentState.status === "error" ? (
            <CommerceCollectionState
              locale={locale}
              state="error"
              onAction={() => {
                setState({ status: "loading" });
                setRetry((value) => value + 1);
              }}
            />
          ) : visibleProducts.length === 0 ? (
            <CommerceCollectionState
              locale={locale}
              state="empty"
              onAction={resetFilters}
            />
          ) : (
            <div className="el-v51-catalog-grid">
              {visibleProducts.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  locale={locale}
                  compared={compared.some(item => item.id === product.id)}
                  compareDisabled={!compared.some(item => item.id === product.id) && compared.length === 3}
                  onCompare={() => setCompared(items => items.some(item => item.id === product.id) ? items.filter(item => item.id !== product.id) : [...items, product])}
                  onQuickAdd={button => void quickAdd(product, button)}
                  adding={adding === product.id}
                  busy={adding !== null}
                  addError={addError === product.id}
                />
              ))}
            </div>
          )}
          {pageCount > 1 ? (
            <nav
              className="el-pagination"
              aria-label={ar ? "صفحات المنتجات" : "Product pages"}
            >
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => update("page", String(page - 1))}
              >
                {ar ? "السابق" : "Previous"}
              </button>
              <span>
                {page} / {pageCount}
              </span>
              <button
                type="button"
                disabled={page >= pageCount}
                onClick={() => update("page", String(page + 1))}
              >
                {ar ? "التالي" : "Next"}
              </button>
            </nav>
          ) : null}
            </div>
          </div>
        </main>
        <StoreFooter locale={locale} />
      </div>
      {added ? <GlassDrawer id="quick-cart" label={ar ? "تمت الإضافة للسلة" : "Added to cart"} onClose={() => setAdded(null)} returnFocus={addTrigger}>
        <div className="el-drawer-heading">
          <h2><span className="el-quick-cart-check"><StoreIcon name="check" size={20} /></span>{ar ? "تمت الإضافة للسلة" : "Added to your cart"}</h2>
          <DrawerClose label={ar ? "إغلاق" : "Close"} onClose={() => setAdded(null)} />
        </div>
        <div className="el-quick-cart-product">
          <ProductMedia src={added.image} alt={added.name} locale={locale} />
          <div className="el-quick-cart-details">
            <p>{added.brand}</p>
            <strong dir="auto">{added.name}</strong>
            <p>{added.previewOnly ? (ar ? "السعر قيد التحديد" : "Price pending") : new Intl.NumberFormat(ar ? "ar-EG" : "en-EG", {style:"currency", currency:"EGP"}).format(added.priceEgp)}</p>
            <p>{ar ? "الكمية المضافة: 1" : "Quantity added: 1"}</p>
            <Link to={`/products/${encodeURIComponent(added.id)}`} onClick={() => setAdded(null)}>{ar ? "التفاصيل" : "View product"}</Link>
          </div>
        </div>
        <div className="el-quick-cart-actions">
          <Link className="el-v51-button" to="/cart" onClick={() => setAdded(null)}>{ar ? "عرض السلة" : "View cart"}</Link>
          <button className="el-ux-secondary" type="button" onClick={() => setAdded(null)}>{ar ? "متابعة التسوق" : "Continue shopping"}</button>
        </div>
      </GlassDrawer> : null}
      {drawerOpen ? (
        <GlassDrawer
          id="catalog-filters"
          label={ar ? "الفلاتر" : "Filters"}
          onClose={closeFilters}
          returnFocus={trigger}
        >
          <div className="el-drawer-heading">
            <h2>{ar ? "الفلاتر" : "Filters"}</h2>
            <DrawerClose label={ar ? "إغلاق الفلاتر" : "Close filters"} onClose={closeFilters} />
          </div>
          {filters}
        </GlassDrawer>
      ) : null}
    </div>
  );
}
