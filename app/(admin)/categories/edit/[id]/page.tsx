"use client"
import { useParams } from "next/navigation"
import { CategoryForm } from "../CategoryForm"
import { useEditCategory } from "../use-edit-category"
export default function EditCategoryPage() {
  const { id } = useParams<{ id: string }>()
  const { formData, setFormData, handleSubmit, loading, initialLoading, error, loaded } = useEditCategory(id)
  if (initialLoading) return <div>Yükleniyor...</div>
  if (!loaded) return <div className="text-red-500">{error || "Kategori yüklenemedi."}</div>
  return (
    <div className="space-y-6">
      {error && <div role="alert" className="text-red-500">{error}</div>}
      <CategoryForm formData={formData} setFormData={setFormData} onSubmit={handleSubmit} loading={loading} />
    </div>
  )
}