import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { ElitedomBrand } from "@/components/store/ElitedomBrand";
import { StoreIcon } from "@/components/store/StoreIcon";
import { ThemeToggle } from "@/components/store/ThemeToggle";
import { GlassDrawer } from "@/components/store/GlassDrawer";
import { useStoreCategories } from "@/hooks/useStoreCategories";
import { restoreSession } from "@/lib/auth-session";
import { loadGuestCart } from "@/lib/cart-data";
import { clientEnv } from "@/lib/env";
import { fetchRichCatalogPage } from "@/lib/catalog-api";
import { normalizeSearchQuery } from "@/lib/search-ux";
import type { Product } from "@/types/store";
import { readPreviewCart } from "@/lib/preview-cart";
export type StoreLocale = "en" | "ar";
export function StoreHeader({
  locale,
  onLocaleChange,
}: {
  locale: StoreLocale;
  onLocaleChange: (locale: StoreLocale) => void;
}) {
  const location = useLocation();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [count, setCount] = useState(() => clientEnv.staticPreview ? readPreviewCart().reduce((total, item) => total + item.quantity, 0) : 0);
  const menuButton = useRef<HTMLButtonElement>(null);
  const categories = useStoreCategories(locale);
  const ar = locale === "ar";
  useEffect(() => {
    let active = true;
    async function refresh() {
      try {
        const session = clientEnv.staticPreview ? null : await restoreSession();
        const cart = await loadGuestCart(locale, session);
        if (active)
          setCount(cart.items.reduce((sum, item) => sum + item.quantity, 0));
      } catch {
        /* Cart page provides recovery. */
      }
    }
    void refresh();
    window.addEventListener("elitedom:cart-updated", refresh);
    return () => {
      active = false;
      window.removeEventListener("elitedom:cart-updated", refresh);
    };
  }, [locale]);
  const [searchInput, setSearchInput] = useState({ key: "", value: "" });
  const routeKey = location.key;
  const currentQuery = searchInput.key === routeKey ? searchInput.value : new URLSearchParams(location.search).get("q") ?? "";
  const [suggestions, setSuggestions] = useState<{query: string; locale: StoreLocale; products: Product[]} | null>(null);
  const [searchFocused, setSearchFocused] = useState(false);
  useEffect(() => {
    const query = normalizeSearchQuery(currentQuery);
    if (!searchFocused || query.length < 2) return;
    let active = true;
    const timer = window.setTimeout(() => {
      void fetchRichCatalogPage({locale, query, limit: 5}).then(result => {
        if (active) setSuggestions({query, locale, products: result.products});
      }).catch(() => { if (active) setSuggestions(null); });
    }, 250);
    return () => { active = false; window.clearTimeout(timer); };
  }, [currentQuery, locale, searchFocused]);
  const matches = searchFocused && suggestions?.query === normalizeSearchQuery(currentQuery) && suggestions.locale === locale ? suggestions.products : [];
  const categoryMatches = searchFocused && currentQuery.trim().length >= 2 ? categories.filter(category => [category.slug,category.name].some(value => value.toLowerCase().includes(normalizeSearchQuery(currentQuery).toLowerCase()) || value.toLowerCase().includes(currentQuery.trim().toLowerCase()))).slice(0,3) : [];
  function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const query = String(
      new FormData(event.currentTarget).get("q") ?? "",
    ).trim();
    setSearchFocused(false);
    navigate(query ? `/catalog?q=${encodeURIComponent(query)}` : "/catalog");
  }
  const selectedCategory = new URLSearchParams(location.search).get("category");
  const isCatalog = location.pathname === "/catalog";
  const closeMenu = () => setOpen(false);
  return (
    <>
      <header className="el-glass-header" data-testid="store-header">
      <a className="el-skip-link" href="#store-main" onClick={(event) => { event.preventDefault(); document.getElementById("store-main")?.focus(); }}>{locale === "ar" ? "انتقل للمحتوى" : "Skip to content"}</a>
        <div className="el-glass-header__row">
          <button
            ref={menuButton}
            className="el-glass-control"
            aria-expanded={open}
            aria-controls={open ? "store-menu" : undefined}
            aria-label={ar ? "افتح القائمة" : "Open navigation"}
            onClick={() => setOpen(true)}
            type="button"
          >
            <StoreIcon name="menu" size={22} />
          </button>
          <Link
            className="el-glass-header__brand"
            to="/"
            aria-label={ar ? "الرئيسية" : "Elitedom home"}
          >
            <ElitedomBrand />
          </Link>
          <nav className="el-glass-nav" aria-label={ar ? "الأقسام" : "Departments"}>
            {categories.slice(0, 5).map(category => <Link key={category.slug} to={`/catalog?category=${encodeURIComponent(category.slug)}`} aria-current={new URLSearchParams(location.search).get("category") === category.slug ? "page" : undefined}>{category.name}</Link>)}
          </nav>
          <div className="el-glass-header__actions">
            <button
              className="el-glass-control el-glass-locale"
              aria-label={ar ? "Switch to English" : "Switch to Arabic"}
              onClick={() => onLocaleChange(ar ? "en" : "ar")}
              type="button"
            >
              {ar ? "EN" : "العربية"}
            </button>
            <ThemeToggle className="el-glass-control" locale={locale} />
            <Link
              className="el-glass-control el-glass-account"
              aria-label={ar ? "الحساب" : "Account"}
              to="/account"
            >
              <StoreIcon name="account" size={21} />
            </Link>
            <Link
              className="el-glass-control"
              aria-label={ar ? "السلة" : "Cart"}
              to="/cart"
            >
              <StoreIcon name="cart" size={21} />
              {count > 0 ? (
                <span className="el-glass-count">{count}</span>
              ) : null}
            </Link>
          </div>
          <form
            key={location.search}
            className="el-glass-search"
            onSubmit={search}
            role="search"
            onFocus={() => setSearchFocused(true)}
            onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setSearchFocused(false); }}
            onKeyDown={event => { if (event.key === "Escape") setSearchFocused(false); }}
          >
            <button className="el-search-submit" type="submit" aria-label={ar ? "بحث" : "Search"}><StoreIcon name="search" size={20} /></button>
            <input
              name="q"
              value={currentQuery}
              onChange={event => {setSearchInput({key: routeKey, value: event.target.value}); setSearchFocused(true);}}
              autoComplete="off"
              aria-label={
                ar
                  ? "ابحث عن منتج أو ماركة"
                  : "Search products, brands or models"
              }
              placeholder={
                ar
                  ? "ابحث عن منتج أو ماركة"
                  : "Search products, brands or models"
              }
              type="search"
            />
            {matches.length > 0 || categoryMatches.length > 0 ? <div className="el-ux-suggestions" aria-label={ar ? "اقتراحات البحث" : "Search suggestions"}><p role="status">{ar ? "اقتراحات المنتجات" : "Suggested products"}</p>{categoryMatches.map(category => <Link key={category.slug} to={`/catalog?category=${encodeURIComponent(category.slug)}`} onClick={() => setSearchFocused(false)}>{category.name} · {ar ? "قسم" : "Category"}</Link>)}{matches.map(product => <Link key={product.id} to={`/products/${encodeURIComponent(product.id)}`} onClick={() => setSearchFocused(false)} dir="auto">{product.name}</Link>)}</div> : null}
          </form>
        </div>
      </header>
      {open ? (
        <GlassDrawer
          id="store-menu"
          label={ar ? "تسوق حسب القسم" : "Shop by department"}
          onClose={() => setOpen(false)}
          returnFocus={menuButton}
        >
          <div className="el-glass-drawer__brand">
            <ElitedomBrand />
            <button className="el-menu-close" aria-label={ar ? "إغلاق القائمة" : "Close menu"} onClick={closeMenu} type="button">
              <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round"><path d="m6 6 12 12M18 6 6 18" /></svg>
            </button>
          </div>
          <nav aria-label={ar ? "قائمة التسوق" : "Shopping navigation"}>
            <div className="el-menu-section">
              <h2>{ar ? "تسوق حسب القسم" : "Shop by department"}</h2>
              <Link to="/catalog" onClick={closeMenu} aria-current={isCatalog && !selectedCategory ? "page" : undefined} className="el-menu-all">
                <span>{ar ? "كل المنتجات" : "All products"}</span>
                <StoreIcon name="chevron" size={16} className="el-menu-arrow" />
              </Link>
              {categories.map(category => (
                <Link key={category.slug} to={`/catalog?category=${encodeURIComponent(category.slug)}`} onClick={closeMenu} aria-current={isCatalog && selectedCategory === category.slug ? "page" : undefined}>
                  <span>{category.name}</span><StoreIcon name="chevron" size={16} className="el-menu-arrow" />
                </Link>
              ))}
            </div>
            <div className="el-menu-section">
              <h2>{ar ? "مساحتك" : "Your space"}</h2>
              <Link to="/account" onClick={closeMenu} aria-current={location.pathname === "/account" ? "page" : undefined}>
                <StoreIcon name="account" size={20} className="el-menu-leading" /><span>{ar ? "حسابك" : "Your account"}</span><StoreIcon name="chevron" size={16} className="el-menu-arrow" />
              </Link>
              <Link to="/cart" onClick={closeMenu} aria-current={location.pathname === "/cart" ? "page" : undefined}>
                <StoreIcon name="cart" size={20} className="el-menu-leading" /><span>{ar ? "سلتك" : "Your cart"}</span>
                {count > 0 ? <span className="el-menu-count" aria-label={ar ? `${count} منتجات في السلة` : `${count} items in cart`}>{count}</span> : <StoreIcon name="chevron" size={16} className="el-menu-arrow" />}
              </Link>
            </div>
          </nav>
          <div className="el-menu-footer">
            <ThemeToggle className="el-menu-theme" locale={locale} showLabel />
            <p><StoreIcon name="cash" size={16} />{ar ? "الدفع عند الاستلام · مصر" : "Cash on delivery · Egypt"}</p>
          </div>
        </GlassDrawer>
      ) : null}
    </>
  );
}
