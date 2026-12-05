// Only exact category synonyms are normalized. Preserve model numbers and brand queries.
const aliases: Record<string, string> = {
  "كيبورد": "keyboard", "لوحة مفاتيح": "keyboard", "ماوس": "mouse", "فأرة": "mouse",
  "سماعة": "headphones", "سماعات": "headphones", "شاحن": "charger", "باور بانك": "power bank",
};
export function normalizeSearchQuery(value: string) {
  const query = value.trim().replace(/\s+/g, " ");
  return aliases[query] ?? query;
}
