"use client"

import { useEffect, useState, type MouseEvent } from "react"
import { fetchApi, fetchMultipartApi } from "@/lib/api"

type DocumentKind = "brochure" | "manual" | "product-information"
type DocumentItem = { id: string; title: string; documentType: DocumentKind; sortOrder: number; isPublished: boolean; url: string; mimeType?: string }
type Envelope<T> = { success?: boolean; data?: T; message?: string }
const categories: { value: DocumentKind; label: string }[] = [
  { value: "brochure", label: "Broşür" }, { value: "manual", label: "Kullanım kılavuzu" }, { value: "product-information", label: "Ürün bilgi formu" },
]
const newDocument = () => ({ title: "", documentType: "brochure" as DocumentKind, sortOrder: 0, isPublished: false })

export function ProductDocumentsEditor({ productId }: { productId: number }) {
  const base = `/admin/product-documents/product/${productId}`
  const [rows, setRows] = useState<DocumentItem[]>([])
  const [draft, setDraft] = useState(newDocument)
  const [file, setFile] = useState<File | null>(null)
  const [linkUrl, setLinkUrl] = useState("")
  const [approved, setApproved] = useState(false)
  const [mode, setMode] = useState<"file" | "link">("file")
  const [loaded, setLoaded] = useState(false)
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState("")
  const [inputKey, setInputKey] = useState(0)
  const parse = (response: Envelope<DocumentItem[]>) => {
    if (response.success !== true || !Array.isArray(response.data)) throw new Error("Doküman listesi doğrulanamadı.")
    return response.data
  }
  const refresh = async () => { setRows(parse(await fetchApi<Envelope<DocumentItem[]>>(base))); setLoaded(true) }
  useEffect(() => {
    let current = true
    setLoaded(false); setRows([]); setNotice("")
    if (!Number.isInteger(productId) || productId <= 0) return
    fetchApi<Envelope<DocumentItem[]>>(base).then(response => { if (current) { setRows(parse(response)); setLoaded(true) } })
      .catch(() => { if (current) setNotice("Dokümanlar yüklenemedi. Sayfayı yenileyin.") })
    return () => { current = false }
  }, [base, productId])
  async function add(event: MouseEvent) {
    event.preventDefault()
    if (!loaded || busy) return
    setBusy(true); setNotice("")
    try {
      if (!approved || !draft.title.trim() || (mode === "file" ? !file || file.size > 10 * 1024 * 1024 : !linkUrl.trim())) throw new Error("Başlık, onaylı kaynak ve geçerli dosya/bağlantı gerekli.")
      const form = new FormData()
      Object.entries(draft).forEach(([key, value]) => form.append(key, String(value)))
      form.append("sourceApproved", String(approved))
      if (mode === "file" && file) form.append("file", file)
      else form.append("linkUrl", linkUrl.trim())
      const result = await fetchMultipartApi<Envelope<DocumentItem>>(base, form)
      if (result.success !== true || !result.data?.id) throw new Error("Doküman kaydedilemedi.")
      setDraft(newDocument()); setInputKey(k => k + 1); setFile(null); setLinkUrl(""); setApproved(false)
      await refresh(); setNotice("Doküman kaydedildi.")
    } catch (error) { setNotice(error instanceof Error ? error.message : "Doküman kaydedilemedi.") } finally { setBusy(false) }
  }
  const updateRow = (id: string, change: Partial<DocumentItem>) => setRows(old => old.map(row => row.id === id ? { ...row, ...change } : row))
  async function save(row: DocumentItem) {
    setBusy(true); setNotice("")
    try {
      const result = await fetchApi<Envelope<DocumentItem>>(`${base}/${row.id}`, { method: "PUT", body: JSON.stringify({ title: row.title, documentType: row.documentType, sortOrder: row.sortOrder, isPublished: row.isPublished }) })
      if (result.success !== true) throw new Error("Doküman güncellenemedi.")
      await refresh(); setNotice("Doküman güncellendi.")
    } catch (error) { setNotice(error instanceof Error ? error.message : "Doküman güncellenemedi.") } finally { setBusy(false) }
  }
  async function remove(row: DocumentItem) {
    if (!window.confirm(`"${row.title}" dokümanı silinsin mi?`)) return
    setBusy(true); setNotice("")
    try { await fetchApi(`${base}/${row.id}`, { method: "DELETE" }); await refresh(); setNotice("Doküman kaldırıldı.") }
    catch (error) { setNotice(error instanceof Error ? error.message : "Doküman kaldırılamadı.") } finally { setBusy(false) }
  }
  const selectKind = (kind: DocumentKind, onChange: (kind: DocumentKind) => void, label: string) =>
    <select aria-label={label} className="min-w-0 rounded border p-2" value={kind} onChange={e => onChange(e.target.value as DocumentKind)}>{categories.map(c => <option key={c.value} value={c.value}>{c.label}</option>)}</select>
  return <section className="space-y-3 rounded-xl border p-4" aria-labelledby="linked-product-documents-title">
    <h3 id="linked-product-documents-title" className="font-semibold">Ürüne bağlı teknik dokümanlar</h3>
    <p className="text-xs text-muted-foreground">Broşür, kılavuz ve bilgi formunu ayrı ayrı kaydedin. Yalnız yayındaki üründe yayımlanan belgeler mağazada görünür. Kaydetme bu bölümde anında yapılır.</p>
    {notice && <p role="status" className="text-sm text-slate-700">{notice}</p>}
    {!loaded ? <p className="text-sm">Doküman listesi bekleniyor.</p> : <fieldset disabled={busy} className="space-y-3">
      {!rows.length && <p className="text-sm text-muted-foreground">Bu ürüne henüz doküman bağlanmadı.</p>}
      {rows.map((row, index) => <div key={row.id} className="grid gap-2 rounded border p-3 sm:grid-cols-2">
        <input aria-label={`Doküman ${index + 1} başlığı`} className="min-w-0 rounded border p-2" value={row.title} maxLength={200} onChange={e => updateRow(row.id, { title: e.target.value })}/>
        {selectKind(row.documentType, kind => updateRow(row.id, { documentType: kind }), `Doküman ${index + 1} türü`)}
        <label className="text-sm">Sıra <input aria-label={`Doküman ${index + 1} sırası`} className="w-24 rounded border p-2" type="number" min={0} max={999} value={row.sortOrder} onChange={e => updateRow(row.id, { sortOrder: e.target.valueAsNumber })}/></label>
        <label className="flex gap-2 items-center text-sm"><input type="checkbox" checked={row.isPublished} onChange={e => updateRow(row.id, { isPublished: e.target.checked })}/> Yayında</label>
        <p className="text-xs break-all sm:col-span-2">{row.mimeType ? "Yüklenen dosya" : row.url}</p>
        <button type="button" className="rounded border px-3 py-2" onClick={() => void save(row)}>Dokümanı güncelle</button>
        <button type="button" className="rounded border px-3 py-2 text-red-700" onClick={() => void remove(row)}>Dokümanı sil</button>
      </div>)}
      {rows.length < 24 && <div className="grid gap-3 rounded border bg-slate-50 p-3">
        <label className="grid gap-1 text-sm">Yeni belge başlığı<input aria-label="Yeni belge başlığı" className="rounded border p-2" maxLength={200} value={draft.title} onChange={e => setDraft({ ...draft, title: e.target.value })}/></label>
        {selectKind(draft.documentType, kind => setDraft({ ...draft, documentType: kind }), "Yeni belge türü")}
        <label className="text-sm">Sıra <input aria-label="Yeni belge sırası" className="w-24 rounded border p-2" type="number" min={0} max={999} value={draft.sortOrder} onChange={e => setDraft({ ...draft, sortOrder: e.target.valueAsNumber })}/></label>
        <label className="text-sm">Kaynak türü <select aria-label="Kaynak türü" className="rounded border p-2" value={mode} onChange={e => { setMode(e.target.value as "file" | "link"); setFile(null); setLinkUrl(""); setInputKey(k => k + 1) }}><option value="file">Dosya (en fazla 10 MB)</option><option value="link">Üretici HTTPS bağlantısı</option></select></label>
        {mode === "file" ? <input key={inputKey} aria-label="Belge dosyası" type="file" accept="application/pdf,image/jpeg,image/png,image/webp" onChange={e => setFile(e.target.files?.[0] ?? null)}/> :
          <input aria-label="Üretici HTTPS bağlantısı" type="text" inputMode="url" placeholder="https://..." className="rounded border p-2" value={linkUrl} onChange={e => setLinkUrl(e.target.value)}/>}
        <label className="flex gap-2 text-sm"><input type="checkbox" checked={approved} onChange={e => setApproved(e.target.checked)}/> Belgenin üretici kaynağından veya onaylı kullanım hakkıyla sağlandığını doğruluyorum.</label>
        <label className="flex gap-2 text-sm"><input type="checkbox" checked={draft.isPublished} onChange={e => setDraft({ ...draft, isPublished: e.target.checked })}/> Belgeyi yayımla</label>
        <button type="button" onClick={add} className="rounded bg-slate-900 px-3 py-2 text-white">Dokümanı ekle</button>
      </div>}
    </fieldset>}
  </section>
}
