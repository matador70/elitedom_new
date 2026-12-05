import { Link } from "react-router-dom";
import type { Product } from "@/types/store";
import type { StoreLocale } from "@/components/store/StoreHeader";
import { ProductMedia } from "@/components/store/ProductMedia";
export function ProductComparison({ products, locale }: { products: Product[]; locale: StoreLocale }) {
  const ar = locale === "ar";
  const unknown = ar ? "غير مؤكد" : "Not confirmed";
  const specs = new Map(products.flatMap(p => p.specs.map(s => [s.code ?? s.label, s.label] as const)));
  const rows = [
    { label: ar ? "الماركة" : "Brand", value: (p: Product) => p.brand || unknown },
    { label: ar ? "القسم" : "Category", value: (p: Product) => p.categoryName || unknown },
    { label: ar ? "السعر" : "Price", value: (p: Product) => p.previewOnly ? unknown : new Intl.NumberFormat(ar ? "ar-EG" : "en-EG", {style:"currency", currency:"EGP"}).format(p.priceEgp) },
    { label: ar ? "التوفر" : "Availability", value: (p: Product) => p.previewOnly ? unknown : p.stockQty > 0 ? (ar ? "متوفر" : "In stock") : p.dropshipEnabled ? (ar ? "حسب الطلب" : "On request") : (ar ? "غير متوفر" : "Out of stock") },
    { label: ar ? "الضمان" : "Warranty", value: (p: Product) => p.warrantyMonths > 0 && !p.previewOnly ? `${p.warrantyMonths} ${ar ? "شهر" : "months"}` : unknown },
    ...Array.from(specs, ([key, label]) => ({ label, value: (p: Product) => p.specs.find(s => (s.code ?? s.label) === key)?.value || unknown })),
  ];
  return <section className="el-ux-comparison"><h2>{ar ? "قارن المواصفات" : "Compare specifications"}</h2>
    <p>{ar ? "المواصفات غير المؤكدة موضحة بدون تخمين." : "Unconfirmed information is clearly marked."}</p>
    <div className="el-ux-table-scroll" tabIndex={0} role="region" aria-label={ar ? "جدول المقارنة" : "Comparison table"}>
      <table><thead><tr><th scope="col">{ar ? "المواصفة" : "Feature"}</th>{products.map(p => <th scope="col" key={p.id}><Link to={`/products/${encodeURIComponent(p.id)}`}><ProductMedia src={p.image} alt="" locale={locale}/><span dir="auto">{p.name}</span></Link></th>)}</tr></thead>
      <tbody>{rows.map((row, i) => <tr key={i}><th scope="row">{row.label}</th>{products.map(p => <td key={p.id} dir="auto">{row.value(p)}</td>)}</tr>)}</tbody></table>
    </div></section>;
}
