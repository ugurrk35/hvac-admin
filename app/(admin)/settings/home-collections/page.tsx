"use client"
import { useEffect, useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { fetchApi } from "@/lib/api"

type Product = { id: number; name: string }
type Collection = { id: string; title: string; eyebrow?: string; isEnabled: boolean; productIds: number[]; maxItems: number; gridColumns: number }
const blank = (): Collection => ({ id: "", title: "Yeni vitrin", eyebrow: "Öne çıkan ürünler", isEnabled: true, productIds: [], maxItems: 4, gridColumns: 4 })

export default function HomeCollectionsPage() {
  const [items, setItems] = useState<Collection[]>([])
  const [active, setActive] = useState(0)
  const [query, setQuery] = useState("")
  const [results, setResults] = useState<Product[]>([])
  const [message, setMessage] = useState("")
  const current = items[active]
  useEffect(() => { void fetchApi<Collection[]>("/admin/home/collections").then(x => setItems(x.length ? x : [blank()])).catch(() => setItems([blank()])) }, [])
  useEffect(() => {
    if (query.trim().length < 3) return
    let active = true
    const timer = setTimeout(() => void fetchApi<{ items: Product[] }>("/admin/AdminProduct?pageNumber=1&pageSize=8&searchTerm=" + encodeURIComponent(query)).then(x => { if (active) setResults(x.items || []) }).catch(() => { if (active) setResults([]) }), 250)
    return () => { active = false; clearTimeout(timer) }
  }, [query])
  const change = (key: keyof Collection, value: unknown) => setItems(x => x.map((item, index) => index === active ? { ...item, [key]: value } : item))
  const move = (target: number) => { const copy = [...items]; [copy[active], copy[target]] = [copy[target], copy[active]]; setItems(copy); setActive(target) }
  const add = (id: number) => { if (current && !current.productIds.includes(id) && current.productIds.length < 8) change("productIds", [...current.productIds, id]) }
  const save = async () => { try { await fetchApi("/admin/home/collections", { method: "POST", body: JSON.stringify(items) }); setMessage("Ana sayfa sıralaması kaydedildi.") } catch { setMessage("Kaydedilemedi.") } }
  return <div className="mx-auto max-w-6xl space-y-6 pb-10"><div className="rounded-2xl bg-gradient-to-r from-slate-950 to-blue-900 p-7 text-white"><h1 className="text-3xl font-bold">Ana sayfa vitrinleri</h1><p className="mt-2 text-sm text-slate-200">İstediğiniz sayıda ürün alanı ekleyin; isimlerini, ürünlerini ve görünme sırasını yönetin.</p></div><div className="grid gap-6 lg:grid-cols-[280px_1fr]"><aside className="space-y-2 rounded-xl border bg-white p-4"><Button className="w-full" variant="outline" onClick={() => { setItems(x => [...x, blank()]); setActive(items.length) }}>+ Yeni alan ekle</Button>{items.map((item, index) => <button key={item.id || index} onClick={() => setActive(index)} className={`w-full rounded-lg px-3 py-3 text-left text-sm ${active === index ? "bg-blue-50 text-blue-800" : "hover:bg-slate-50"}`}><b className="block">{index + 1}. {item.title}</b><small className="text-muted-foreground">{item.isEnabled ? "Yayında" : "Pasif"} · {item.productIds.length} ürün</small></button>)}</aside>{current && <main className="space-y-5 rounded-xl border bg-white p-6"><div className="flex items-center justify-between"><h2 className="text-xl font-semibold">{active + 1}. alan</h2><div className="flex gap-2"><Button variant="outline" disabled={active === 0} onClick={() => move(active - 1)}>↑</Button><Button variant="outline" disabled={active === items.length - 1} onClick={() => move(active + 1)}>↓</Button><Button variant="destructive" onClick={() => { const copy = items.filter((_, index) => index !== active); setItems(copy.length ? copy : [blank()]); setActive(Math.max(0, active - 1)) }}>Sil</Button></div></div><div className="grid gap-4 md:grid-cols-2"><label><Label>Başlık</Label><Input value={current.title} onChange={e => change("title", e.target.value)} /></label><label><Label>Üst başlık</Label><Input value={current.eyebrow || ""} onChange={e => change("eyebrow", e.target.value)} /></label><label><Label>Görünecek ürün</Label><Input type="number" min="1" max="8" value={current.maxItems} onChange={e => change("maxItems", Number(e.target.value))} /></label><label className="flex items-center gap-2 pt-6"><input type="checkbox" checked={current.isEnabled} onChange={e => change("isEnabled", e.target.checked)} />Yayında</label></div><div className="space-y-2"><Label>Ürün ekle</Label><Input value={query} onChange={e => { setQuery(e.target.value); if (e.target.value.trim().length < 3) setResults([]) }} placeholder="En az 3 harf ile ürün ara" />{results.map(product => <div key={product.id} className="flex items-center justify-between rounded border px-3 py-2 text-sm"><span>{product.name}</span><Button size="sm" variant="outline" onClick={() => add(product.id)}>Ekle</Button></div>)}</div><div><Label>Seçilen ürünler</Label><div className="mt-2 flex flex-wrap gap-2">{current.productIds.map(id => <button key={id} className="rounded bg-slate-100 px-2 py-1 text-xs" onClick={() => change("productIds", current.productIds.filter(x => x !== id))}>#{id} ×</button>)}{!current.productIds.length && <p className="text-sm text-muted-foreground">Henüz ürün seçilmedi.</p>}</div></div></main>}</div><div className="flex items-center gap-3"><Button onClick={() => void save()}>Kaydet ve yayınla</Button>{message && <span className="text-sm text-muted-foreground">{message}</span>}</div></div>
}
