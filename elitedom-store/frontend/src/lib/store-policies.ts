export const policyTopics = ["delivery", "support", "privacy", "terms", "returns"] as const;
export type PolicyTopic = typeof policyTopics[number];
export type PolicyEntry = { en: string[]; ar: string[] };
export type StorePolicies = {
  approved: boolean;
  effectiveDate: string;
  supportEmail: string;
  supportPhone: string;
  pages: Record<PolicyTopic, PolicyEntry>;
};

// Public, version-controlled copy. Never store provider secrets here.
export const storePolicies: StorePolicies = {
  approved: false,
  effectiveDate: "",
  supportEmail: "",
  supportPhone: "",
  pages: {
    delivery: { en: [], ar: [] },
    support: { en: [], ar: [] },
    privacy: { en: [], ar: [] },
    terms: { en: [], ar: [] },
    returns: { en: [], ar: [] },
  },
};

export function hasApprovedStorePolicies(config: StorePolicies): boolean {
  return config.approved &&
    /^\d{4}-\d{2}-\d{2}$/.test(config.effectiveDate) &&
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(config.supportEmail) &&
    /^\+?[0-9 ()-]{7,20}$/.test(config.supportPhone) &&
    policyTopics.every((topic) => ["en", "ar"].every((language) =>
      config.pages[topic][language as "en" | "ar"].some((paragraph) => paragraph.trim().length > 0)));
}
