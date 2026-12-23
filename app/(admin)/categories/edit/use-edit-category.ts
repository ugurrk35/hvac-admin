"use client"
import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { categoriesApi } from "@/lib/api"
import { categoryFormFromResponse, requiredCategoryFields } from "@/lib/catalog-form"
import type { UpdateCategoryPayload } from "@/lib/types"
const INITIAL_FORM_DATA: UpdateCategoryPayload = {
  id: 0, name: "", slug: "", description: "",
  metaTitle: "", metaDescription: "", metaKeywords: "", canonicalUrl: "",
  ogTitle: "", ogDescription: "", ogImage: "", twitterCardType: ""
}
export function useEditCategory(id: string) {
  const router = useRouter()
  const [formData, setFormData] = useState<UpdateCategoryPayload>(INITIAL_FORM_DATA)
  const [loading, setLoading] = useState(false)
  const [initialLoading, setInitialLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [loaded, setLoaded] = useState(false)
  useEffect(() => {
    let cancelled = false
    setInitialLoading(true)
    setLoaded(false)
    setError(null)
    const fetchCategory = async () => {
      try {
        const response = await categoriesApi.getCategory(Number(id))
        const data = response.data
        if (!response.success || !data || data.id !== Number(id)) throw new Error(response.message || "Kategori yüklenemedi.")
        if (cancelled) return
        setFormData(categoryFormFromResponse(data))
        setLoaded(true)
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : "Kategori yüklenemedi.")
      } finally {
        if (!cancelled) setInitialLoading(false)
      }
    }
    void fetchCategory()
    return () => { cancelled = true }
  }, [id])
  const handleSubmit = async () => {
    if (!loaded || formData.id !== Number(id) || !requiredCategoryFields(formData, false)) {
      setError("Geçerli bir kategori adı ve SEO URL girin.")
      return
    }
    try {
      setLoading(true)
      setError(null)
      const response = await categoriesApi.updateCategory(Number(id), formData)
      if (!response.success) throw new Error(response.message || "Kategori güncellenemedi.")
      router.push("/categories")
    } catch (err) {
      setError(err instanceof Error ? err.message : "Kategori güncellenemedi.")
    } finally { setLoading(false) }
  }
  return { formData, setFormData, loading, error, handleSubmit, initialLoading, loaded }
}