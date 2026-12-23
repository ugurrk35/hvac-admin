export function generateSlug(value: string): string {
  return value.toLocaleLowerCase("tr-TR").replace(/\u0131/g, "i")
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "")
}
export function isCanonicalSlug(value: string): boolean {
  return typeof value === "string" && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value)
}
const validId = (value: number) => Number.isSafeInteger(value) && value > 0
export function normalizeCategoryIds(categoryId: number, additionalCategoryIds: readonly number[],
  categories: readonly { id: number }[]): number[] {
  const allowed = new Set(categories.map(category => category.id).filter(validId))
  if (!validId(categoryId) || !allowed.has(categoryId)) throw new Error("Geçerli bir ana kategori seçin.")
  const unique = [...new Set(additionalCategoryIds)].filter(id => id !== categoryId)
  if (unique.some(id => !validId(id) || !allowed.has(id))) throw new Error("Geçersiz ek kategori seçimi.")
  return unique
}
export function requiredCategoryFields(value: { name: string; slug: string; description: string; metaTitle: string; metaDescription: string }, requireSeo: boolean): boolean {
  return Boolean(value.name.trim() && isCanonicalSlug(value.slug) &&
    (!requireSeo || (value.description.trim() && value.metaTitle.trim() && value.metaDescription.trim())))
}
export function validProductBasics(value: { name: string; slug: string; sku: string; basePrice: number; categoryId: number; additionalCategoryIds: readonly number[] }, categories: readonly { id: number }[]): boolean {
  if (!value.name?.trim() || !value.sku?.trim() || !isCanonicalSlug(value.slug) || !Number.isFinite(value.basePrice) || value.basePrice <= 0) return false
  try { normalizeCategoryIds(value.categoryId, value.additionalCategoryIds, categories); return true } catch { return false }
}

export function validCategoryLookup(value: unknown): value is { id: number; name: string }[] {
  if (!Array.isArray(value) || !value.length) return false
  return value.every(row => row !== null && typeof row === "object" && validId(row.id) && typeof row.name === "string" && Boolean(row.name.trim())) &&
    new Set(value.map(row => row.id)).size === value.length
}
export function categoryFormFromResponse(data: { id: number; name: string; slug: string; description?: string | null;
  metaTitle?: string | null; metaDescription?: string | null; metaKeywords?: string | null; canonicalUrl?: string | null;
  ogTitle?: string | null; ogDescription?: string | null; ogImage?: string | null; twitterCardType?: string | null }) {
  return { id: data.id, name: data.name, slug: data.slug, description: data.description ?? "",
    metaTitle: data.metaTitle ?? "", metaDescription: data.metaDescription ?? "",
    metaKeywords: data.metaKeywords ?? "", canonicalUrl: data.canonicalUrl ?? "",
    ogTitle: data.ogTitle ?? "", ogDescription: data.ogDescription ?? "",
    ogImage: data.ogImage ?? "", twitterCardType: data.twitterCardType ?? "" }
}