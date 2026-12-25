"use client"

import { useEffect, useState, type ChangeEvent } from "react"
import Image from "next/image"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { fetchApi, fetchMultipartApi } from "@/lib/api"

type Settings = { hasLogo: boolean; version?: string | null }
type Envelope = { success?: boolean; data?: Settings; message?: string }
const endpoint = "/admin/site-branding"
const maxBytes = 5 * 1024 * 1024
const types = ["image/png", "image/jpeg", "image/webp"]
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
function parse(response: Envelope): Settings {
  const data = response.data
  if (response.success !== true || !data || typeof data.hasLogo !== "boolean" ||
      (data.hasLogo ? typeof data.version !== "string" || !uuid.test(data.version) : data.version != null))
    throw new Error("Logo ayarları doğrulanamadı.")
  return data
}

export default function SiteBrandingPage() {
  const [current, setCurrent] = useState<Settings | null>(null)
  const [file, setFile] = useState<File | null>(null)
  const [preview, setPreview] = useState<string | null>(null)
  const [inputKey, setInputKey] = useState(0)
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState("")
  const [error, setError] = useState("")
  const [reset, setReset] = useState(false)
  useEffect(() => {
    let active = true
    fetchApi<Envelope>(endpoint, { cache: "no-store" }).then(response => {
      if (active) setCurrent(parse(response))
    }).catch(() => { if (active) setError("Logo ayarları yüklenemedi. Sayfayı yenileyin.") })
    return () => { active = false }
  }, [])
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview) }, [preview])

  function select(event: ChangeEvent<HTMLInputElement>) {
    const next = event.target.files?.[0] ?? null
    setError(""); setNotice(""); setReset(false)
    if (next && (!types.includes(next.type) || next.size <= 0 || next.size > maxBytes)) {
      setFile(null); setPreview(null); setInputKey(k => k + 1)
      setError("En fazla 5 MB PNG, JPG veya WebP dosyası seçin.")
      return
    }
    setFile(next); setPreview(next ? URL.createObjectURL(next) : null)
  }

  async function publish() {
    if (!current || !file || busy) return
    setBusy(true); setError(""); setNotice("")
    try {
      const form = new FormData()
      form.append("file", file)
      if (current.version) form.append("expectedVersion", current.version)
      const result = parse(await fetchMultipartApi<Envelope>(endpoint + "/logo", form))
      if (!result.hasLogo) throw new Error("Logo kaydı doğrulanamadı.")
      setCurrent(result); setFile(null); setPreview(null); setInputKey(k => k + 1)
      setNotice("Logo kaydedildi ve mağazada yayınlandı.")
    } catch (e) { setError(e instanceof Error ? e.message : "Logo kaydedilemedi.") }
    finally { setBusy(false) }
  }

  async function restore() {
    if (!current?.version || !reset || busy) return
    setBusy(true); setError(""); setNotice("")
    try {
      const result = parse(await fetchApi<Envelope>(endpoint + "/logo?expectedVersion=" + encodeURIComponent(current.version), { method: "DELETE" }))
      if (result.hasLogo) throw new Error("Varsayılan logo geri yüklenemedi.")
      setCurrent(result); setReset(false); setFile(null); setPreview(null); setInputKey(k => k + 1)
      setNotice("Varsayılan logo geri yüklendi.")
    } catch (e) { setError(e instanceof Error ? e.message : "Logo geri yüklenemedi.") }
    finally { setBusy(false) }
  }

  const publishedSrc = current?.hasLogo && current.version ? "/api/backend/site-branding/logo/" + current.version : null
  return <div className="space-y-6 p-4 md:p-6">
    <h1 className="text-2xl font-bold">Site logosu</h1>
    <p className="text-sm text-muted-foreground">Mağazanın üst menüsündeki tam marka logosunu değiştirin. Tema renkleri değişmez.</p>
    <Card className="space-y-4 p-4 md:p-6 max-w-2xl">
      <h2 className="font-semibold">Yayındaki logo</h2>
      {current ? publishedSrc ? <div className="rounded border p-4 bg-white"><Image alt="Yayındaki site logosu" src={publishedSrc} width={300} height={100} unoptimized className="max-w-full object-contain"/></div> :
        <p className="text-sm">Varsayılan Kombi Klima Burada logosu kullanılıyor.</p> : <p>Logo ayarları yükleniyor…</p>}
      <label htmlFor="site-logo-file" className="block font-medium">Yeni logo dosyası</label>
      <input key={inputKey} id="site-logo-file" type="file" accept="image/png,image/jpeg,image/webp" onChange={select} disabled={!current || busy} className="block w-full rounded border p-2 text-sm"/>
      <p className="text-xs text-muted-foreground">PNG (şeffaf arka plan önerilir), JPG veya WebP. En fazla 5 MB, 2048 × 2048 piksel; yatay logo önerilir.</p>
      {preview && <div className="rounded border p-4 bg-white"><p className="mb-2 text-xs text-gray-600">Yeni logo önizlemesi</p><Image src={preview} alt="Yeni logo önizlemesi" width={300} height={100} unoptimized className="max-w-full object-contain" onError={() => {setError("Görsel okunamadı.");setFile(null);setPreview(null);setInputKey(k=>k+1)}}/></div>}
      <div className="flex flex-wrap gap-2">
        <Button type="button" disabled={!current || !file || busy} onClick={() => void publish()}>{busy ? "Kaydediliyor…" : "Logoyu yayınla"}</Button>
        {file && <Button type="button" variant="outline" disabled={busy} onClick={() => {setFile(null);setPreview(null);setInputKey(k=>k+1)}}>Vazgeç</Button>}
      </div>
      {current?.hasLogo && <div className="space-y-2 border-t pt-4">
        <label className="flex items-start gap-2 text-sm"><input type="checkbox" checked={reset} onChange={e=>setReset(e.target.checked)} disabled={busy}/> Varsayılan logoya dönmek istiyorum.</label>
        <Button type="button" variant="outline" disabled={!reset || busy} onClick={() => void restore()}>Varsayılan logoya dön</Button>
      </div>}
      {notice && <p role="status" className="text-sm text-green-700">{notice}</p>}
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
    </Card>
  </div>
}
