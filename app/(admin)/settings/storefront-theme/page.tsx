"use client"

import { useEffect, useMemo, useState } from "react"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { fetchApi } from "@/lib/api"
import { contrastRatio, validColor, themePreview } from "./theme-preview"

type Mode = "default" | "custom"
type Colors = Record<string, string>
type Token = { key: string; label: string; group: string; defaultValue: string }
type Settings = { activeMode: Mode; version: string | null; draftColors: Colors; publishedColors: Colors; tokens: Token[] }
type Envelope = { success?: boolean; data?: Settings; message?: string }
const endpoint = "/admin/storefront-theme"
const tokenKey = /^theme-[a-z0-9-]+$/
const equal = (a: Colors, b: Colors) => Object.keys(a).length === Object.keys(b).length && Object.entries(a).every(([k,v])=>b[k]===v)

function parse(response: Envelope): Settings {
  const d = response.data
  if (!response.success || !d || !["default","custom"].includes(d.activeMode) || (d.version != null && typeof d.version !== "string") ||
    !Array.isArray(d.tokens) || !d.tokens.length || !d.draftColors || !d.publishedColors)
    throw new Error("Tema ayarları doğrulanamadı.")
  const keys = new Set<string>()
  for (const t of d.tokens) {
    if (!tokenKey.test(t.key) || keys.has(t.key) || !validColor(t.defaultValue) || typeof t.label!=="string" || typeof t.group!=="string")
      throw new Error("Tema renk kataloğu geçersiz.")
    keys.add(t.key)
  }
  for (const colors of [d.draftColors,d.publishedColors])
    if (Object.entries(colors).some(([key,value])=>!keys.has(key)||!validColor(value))) throw new Error("Tema renkleri geçersiz.")
  return {...d,version:d.version??null}
}

const presetColors = [
  "#FFFFFF", "#F5F8FA", "#E5E7EB", "#9CA3AF", "#475569", "#111827",
  "#174E3D", "#103B2E", "#16A34A", "#84CC16", "#D8E95D", "#FACC15",
  "#F37021", "#EA580C", "#DC2626", "#DB2777", "#9333EA", "#4F46E5",
  "#174D78", "#2563EB", "#0EA5E9", "#0891B2", "#0D9488", "#000000",
]

function ColorPalette({ token, value, disabled, triggerDisabled, open, onToggle, onChange }: {
  token: Token; value: string; disabled: boolean; triggerDisabled: boolean; open: boolean; onToggle: () => void; onChange: (value: string) => void
}) {
  const selected = validColor(value) ? value : token.defaultValue
  const rgb = selected.slice(0, 7).toUpperCase()
  const alpha = selected.length === 9 ? selected.slice(7).toUpperCase() : ""
  const triggerId = token.key + "-palette-trigger"
  const panelId = token.key + "-palette"
  const choose = (hex: string) => onChange(hex.toUpperCase() + alpha)
  return <div className="space-y-2" onKeyDown={e => {
    if (open && e.key === "Escape") {
      e.preventDefault()
      onToggle()
      document.getElementById(triggerId)?.focus()
    }
  }}>
    <div className="flex flex-wrap items-center gap-2">
      <button id={triggerId} type="button" disabled={triggerDisabled} aria-label={token.label + " renk paleti"} aria-expanded={open && !disabled} aria-controls={panelId}
        onClick={onToggle} className="inline-flex items-center gap-2 min-h-11 rounded-lg border px-2 py-1.5 text-sm font-medium hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 disabled:opacity-50 disabled:cursor-not-allowed">
        <span className="relative inline-block rounded-md border w-9 h-8 overflow-hidden shrink-0" style={{backgroundImage:"repeating-conic-gradient(#e5e7eb 0% 25%, #ffffff 0% 50%)",backgroundSize:"12px 12px"}}>
          <span className="absolute inset-0" style={{backgroundColor:selected}}/>
        </span>
        <span>Renk seç</span><span aria-hidden="true" className="text-muted-foreground">{open && !disabled ? "▴" : "▾"}</span>
      </button>
      <input id={token.key+"-hex"} aria-label={token.label+" HEX kodu"} title="HEX kodu (isteğe bağlı)" className="border rounded px-2 py-2 text-sm font-mono w-28" disabled={disabled} maxLength={9} value={value} onChange={e=>onChange(e.target.value)} aria-invalid={!validColor(value)} aria-describedby={token.key+"-hint"}/>
    </div>
    {open && !disabled && <section id={panelId} aria-label={token.label+" renk seçenekleri"} className="rounded-lg border bg-background p-3 space-y-3">
      <div className="flex items-center justify-between"><p className="text-sm font-semibold">Renk paleti</p><button type="button" onClick={()=>{onToggle();document.getElementById(triggerId)?.focus()}} className="rounded border px-2 py-1 text-xs">Kapat</button></div>
      <div className="grid grid-cols-6 gap-1.5">
        {Array.from(new Set([token.defaultValue.slice(0,7).toUpperCase(), ...presetColors])).map(hex=>
          <button key={hex} type="button" title={hex} aria-label={"Rengi seç "+hex} aria-pressed={rgb===hex}
            onClick={()=>choose(hex)} className={"relative h-9 rounded border shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 "+(rgb===hex?"ring-2 ring-foreground ring-offset-1":"hover:ring-2 hover:ring-muted-foreground")} style={{backgroundColor:hex}}>
            {rgb===hex&&<span aria-hidden="true" className="absolute inset-0 flex items-center justify-center font-bold text-white" style={{textShadow:"0 1px 3px #000, 0 0 2px #000"}}>✓</span>}
          </button>)}
      </div>
      <label className="flex items-center justify-between gap-2 text-sm">Tüm renklerden seç
        <input type="color" aria-label={token.label+" özel renk seçici"} value={rgb.toLowerCase()} onChange={e=>choose(e.target.value)} className="cursor-pointer h-10 w-16 rounded border"/>
      </label>
      <label className="block text-sm">Opaklık: {Math.round((alpha?parseInt(alpha,16):255)*100/255)}%
        <input type="range" min={0} max={255} step={1} aria-label={token.label+" opaklık"} value={alpha?parseInt(alpha,16):255} onChange={e=>{const a=Number(e.target.value);onChange(rgb+(a===255?"":a.toString(16).padStart(2,"0").toUpperCase()))}} className="block w-full accent-primary"/>
      </label>
      <p className="text-xs text-muted-foreground">Seçim yalnızca taslağı ve önizlemeyi günceller.</p>
    </section>}
  </div>
}
export default function StorefrontThemePage(){
  const [settings,setSettings]=useState<Settings|null>(null)
  const [colors,setColors]=useState<Colors>({})
  const [mode,setMode]=useState<Mode>("default")
  const [search,setSearch]=useState("")
  const [group,setGroup]=useState("")
  const [mobile,setMobile]=useState(false)
  const [hover,setHover]=useState(false)
  const [openPalette,setOpenPalette]=useState<string|null>(null)
  const [expanded,setExpanded]=useState<string[]>(["Temel palet"])
  const [confirm,setConfirm]=useState(false)
  const [busy,setBusy]=useState(false)
  const [error,setError]=useState("")
  const [notice,setNotice]=useState("")
  const [conflict,setConflict]=useState(false)
  const dirty=!!settings&&!equal(colors,settings.draftColors)
  const invalid=Object.values(colors).some(c=>!validColor(c))
  useEffect(()=>{
    let active=true
    fetchApi<Envelope>(endpoint,{cache:"no-store"}).then(r=>{if(!active)return;const d=parse(r);setSettings(d);setColors({...d.draftColors});setMode(d.activeMode)})
      .catch(()=>{if(active)setError("Tema ayarları yüklenemedi. Sayfayı yenileyin.")})
    return ()=>{active=false}
  },[])
  useEffect(()=>{
    if(!dirty)return
    const guard=(e:BeforeUnloadEvent)=>{e.preventDefault();e.returnValue=""}
    window.addEventListener("beforeunload",guard)
    const guardLinks=(e:MouseEvent)=>{
      const target=e.target instanceof Element?e.target.closest("a[href]"):null
      if(target && target.getAttribute("href")!=="/settings/storefront-theme" && !window.confirm("Kaydedilmemiş değişiklikler var. Ayrılmak istiyor musunuz?")){e.preventDefault();e.stopPropagation()}
    }
    document.addEventListener("click",guardLinks,true)
    return ()=>{window.removeEventListener("beforeunload",guard);document.removeEventListener("click",guardLinks,true)}
  },[dirty])
  const groups=useMemo(()=>Array.from(new Set(settings?.tokens.map(t=>t.group)||[])).sort((a,b)=>a==="Temel palet"?-1:b==="Temel palet"?1:a.localeCompare(b,"tr")),[settings])
  const tokens=useMemo(()=>settings?.tokens.filter(t=>(!group||group===t.group)&&[t.label,t.key,t.group].some(x=>x.toLocaleLowerCase("tr").includes(search.toLocaleLowerCase("tr"))))||[],[settings,group,search])
  const palette=useMemo(()=>Object.fromEntries((settings?.tokens||[]).map(t=>[t.key,mode==="custom"&&validColor(colors[t.key])?colors[t.key]:t.defaultValue])),[settings,colors,mode])
  const preview=themePreview(palette)
  const warnings=[
    ["Menü metni",preview.menuText,preview.menu,4.5],
    ["Buton metni",preview.buttonText,preview.button,4.5],
    ["Buton hover metni",preview.buttonText,preview.buttonHover,4.5],
    ["Sayfa metni",preview.text,preview.background,4.5],
    ["Kart metni",preview.text,preview.card,4.5],
    ["Fiyat",preview.price,preview.card,3],
    ["Form kenarlığı",preview.border,preview.input,3],
    ["Alt menü metni",preview.footerText,preview.footer,4.5],
  ] as const
  function change(key:string,value:string){
    setColors(c=>({...c,[key]:value}));setConfirm(false);setNotice("");setError("")
  }
  function reset(key:string){
    setColors(c=>{const next={...c};delete next[key];return next});setConfirm(false);setNotice("")
  }
  async function write(kind:"draft"|"publish"){
    if(!settings||busy||conflict||invalid||(kind==="publish"&&(!confirm||dirty)))return
    setBusy(true);setError("");setNotice("")
    try {
      const body=kind==="draft"?{expectedVersion:settings.version,colors}:{expectedVersion:settings.version,mode}
      const d=parse(await fetchApi<Envelope>(endpoint+"/"+kind,{method:kind==="draft"?"PUT":"POST",body:JSON.stringify(body)}))
      setSettings(d);setColors({...d.draftColors});setConfirm(false)
      setNotice(kind==="draft"?"Taslak kaydedildi. Mağaza değişmedi.":mode==="default"?"Varsayılan tema yayımlandı. Özel taslak korundu.":"Özel tema yayımlandı.")
    }catch(e){
      if((e as {status?:number}).status===409){setConflict(true);setError("Tema başka bir oturumda değişti. Değişiklikleriniz korunuyor; yeni sürümü yüklemek için sayfayı yenileyin.")}
      else setError(e instanceof Error?e.message:"Tema işlemi başarısız.")
    }finally{setBusy(false)}
  }
  return <div className="space-y-5 p-4 md:p-6 min-w-0">
    <h1 className="text-2xl font-bold">Tema Yönetimi</h1>
    <p className="text-sm text-muted-foreground">Varsayılan görünüm korunur. Özel taslak sadece önizlemeyi değiştirir; yayınlamadan mağazaya yansımaz. Logo bu ayardan bağımsızdır.</p>
    {error&&<p className="rounded border border-red-300 p-3 text-sm text-red-800 break-words" role="alert">{error}</p>}
    {notice&&<p className="rounded border border-green-300 p-3 text-sm text-green-800" role="status">{notice}</p>}
    {!settings?<p>Temalar yükleniyor…</p>:<>
    <Card className="p-4 space-y-3">
      <p className="font-semibold">Yayında: <span>{settings.activeMode==="default"?"Varsayılan tema":"Özel tema"}</span></p>
      <fieldset disabled={busy||conflict} className="flex flex-wrap gap-4">
        <legend className="sr-only">Önizlenecek ve yayınlanacak tema</legend>
        <label className="flex gap-2 items-center"><input type="radio" name="theme-mode" checked={mode==="default"} onChange={()=>{setMode("default");setOpenPalette(null);setConfirm(false)}}/> Varsayılan tema</label>
        <label className="flex gap-2 items-center"><input type="radio" name="theme-mode" checked={mode==="custom"} onChange={()=>{setMode("custom");setConfirm(false)}}/> Özel tema</label>
      </fieldset>
      {dirty&&<p role="status" className="text-sm text-amber-800">Kaydedilmemiş renk değişiklikleri var.</p>}
      <div className="flex flex-wrap gap-2">
        <Button disabled={busy||conflict||invalid||!dirty} type="button" onClick={()=>void write("draft")}>Taslağı kaydet</Button>
        <Button disabled={busy||!dirty} type="button" variant="outline" onClick={()=>{setColors({...settings.draftColors});setConfirm(false)}}>Değişiklikleri geri al</Button>
      </div>
      <label className="flex gap-2 items-start text-sm"><input type="checkbox" checked={confirm} disabled={busy||dirty||invalid||conflict} onChange={e=>setConfirm(e.target.checked)}/> {mode==="default"?"Varsayılan tema yayınlanacak; özel taslak silinmeyecek.":"Kaydedilmiş özel temayı tüm ziyaretçilere yayınlamak istiyorum."}</label>
      <Button disabled={busy||!confirm||dirty||invalid||conflict} type="button" onClick={()=>void write("publish")}>{mode==="default"?"Varsayılanı yayınla":"Özel temayı yayınla"}</Button>
    </Card>
    <Card className="p-4 space-y-3">
      <div className="flex flex-wrap justify-between gap-2"><h2 className="font-semibold">Yerel önizleme</h2><div className="flex flex-wrap gap-2"><Button variant={mobile?"default":"outline"} size="sm" onClick={()=>setMobile(true)}>Mobil (390 px)</Button><Button variant={!mobile?"default":"outline"} size="sm" onClick={()=>setMobile(false)}>Masaüstü</Button><Button variant="outline" size="sm" aria-pressed={hover} onClick={()=>setHover(!hover)}>Hover örneği</Button></div></div>
      <p className="text-xs text-muted-foreground">Örnek bileşenler; gerçek mağazaya hiçbir değişiklik gönderilmez.</p>
      <div className="overflow-x-auto"><section data-testid="theme-preview" className="rounded border overflow-hidden mx-auto" style={{width:mobile?390:"100%",minWidth:mobile?390:0,background:preview.background,color:preview.text}}>
        <div className="p-2 text-sm" style={{background:preview.menu,color:preview.menuText}}>Kombi Klima Burada • Ana menü • Kategoriler</div>
        <div className="p-3 space-y-2">
          <h3 className="font-semibold">Örnek ürün</h3>
          <div className="rounded border p-3 space-y-2" style={{background:preview.card,borderColor:preview.border}}>
            <div className="text-xl font-bold" style={{color:preview.price}}>₺24.900</div>
            <p className="text-sm">Ürün açıklaması ve stok bilgisi</p>
            <div className="rounded p-2 text-sm border" style={{background:preview.input,borderColor:preview.border,color:preview.text}}>Adınız / Form alanı</div>
            <div className="rounded px-3 py-2 inline-block font-semibold text-sm" style={{background:hover?preview.buttonHover:preview.button,color:preview.buttonText}}>Sepete ekle</div>
            <span className="ml-2 text-sm" style={{color:preview.link}}>Ürün detayları</span>
          </div>
        </div><div className="p-2 text-sm" style={{background:preview.footer,color:preview.footerText}}>Alt menü • İletişim • Yardım</div>
      </section></div>
      <div className="text-sm space-y-1"><h3 className="font-medium">Kontrast kontrolü (yaklaşık)</h3>
        {warnings.map(([label,a,b,limit])=>{const ratio=contrastRatio(a,b,preview.background);return <p key={label} className={ratio<limit?"text-amber-800":"text-green-800"}>{label}: {ratio.toFixed(2)}:1 / hedef {limit}:1 {ratio<limit?"— Düşük kontrast; daha açık veya koyu renk seçin.":"— Uygun"}</p>})}
      </div>
    </Card>
    <Card className="p-4 space-y-3">
      <div className="flex flex-wrap justify-between gap-2"><h2 className="font-semibold">Özel tema renkleri</h2><Button variant="outline" size="sm" disabled={busy||mode!=="custom"||conflict||!Object.keys(colors).length} onClick={()=>{setColors({});setConfirm(false)}}>Tüm renkleri varsayılana sıfırla</Button></div>
      {mode==="default"&&<p className="text-sm text-muted-foreground">Renkleri düzenlemek için Özel tema seçin; varsayılan değerler değiştirilemez.</p>}
      <div className="grid gap-2 md:grid-cols-2">
        <label className="text-sm">Renk ara<input className="block w-full rounded border p-2 mt-1" type="search" value={search} onChange={e=>setSearch(e.target.value)} placeholder="Menü, buton, arka plan…"/></label>
        <label className="text-sm">Renk grubu<select className="block w-full rounded border p-2 mt-1" value={group} onChange={e=>setGroup(e.target.value)}><option value="">Tümü</option>{groups.map(g=><option key={g}>{g}</option>)}</select></label>
      </div><p className="text-xs text-muted-foreground">{tokens.length} renk</p>
      {groups.filter(g=>tokens.some(t=>t.group===g)).map(g=><section key={g} className="border-t pt-3 space-y-2"><div className="flex gap-2 flex-wrap items-center justify-between"><button type="button" className="font-semibold text-left" aria-expanded={!!search||!!group||expanded.includes(g)} onClick={()=>setExpanded(xs=>xs.includes(g)?xs.filter(x=>x!==g):[...xs,g])}>{g} ({tokens.filter(t=>t.group===g).length}) {expanded.includes(g)?"−":"+"}</button><Button size="sm" variant="outline" disabled={mode!=="custom"||busy||conflict||!settings.tokens.some(t=>t.group===g&&t.key in colors)} onClick={()=>{setColors(c=>Object.fromEntries(Object.entries(c).filter(([k])=>!settings.tokens.some(t=>t.key===k&&t.group===g))));setConfirm(false)}}>Grubu sıfırla</Button></div>{(!!search||!!group||expanded.includes(g))&&<div className="grid gap-3 lg:grid-cols-2">{tokens.filter(t=>t.group===g).map(t=>{
        const value=colors[t.key]??t.defaultValue
        const disabled=busy||conflict||mode!=="custom"
        return <div key={t.key} className="rounded border p-3 min-w-0 space-y-1">
          <label htmlFor={t.key+"-hex"} className="block text-sm font-medium break-words">{t.label}</label>
          <ColorPalette token={t} value={value} disabled={disabled} triggerDisabled={busy||conflict} open={openPalette===t.key} onToggle={()=>{if(mode==="default"){setMode("custom");setConfirm(false);setOpenPalette(t.key)}else setOpenPalette(k=>k===t.key?null:t.key)}} onChange={v=>change(t.key,v)}/>
          <div className="flex flex-wrap items-center gap-2">
            <Button size="sm" variant="outline" disabled={disabled||!(t.key in colors)} onClick={()=>reset(t.key)}>Sıfırla</Button>
          </div>{(t.key in colors)&&validColor(value)&&<Button size="sm" variant="outline" disabled={disabled} onClick={()=>{const matches=settings.tokens.filter(x=>x.defaultValue.toUpperCase()===t.defaultValue.toUpperCase());if(window.confirm(matches.length+" aynı varsayılan renkli öğeye bu rengi uygulamak istiyor musunuz?")){setColors(c=>({...c,...Object.fromEntries(matches.map(x=>[x.key,value]))}));setConfirm(false)}}}>Aynı varsayılan renklere uygula</Button>}<p id={t.key+"-hint"} className="text-xs break-words">Varsayılan: {t.defaultValue}{!validColor(value)&&<span className="text-red-800"> • #RRGGBB veya #RRGGBBAA gerekli.</span>}</p>
        </div>
      })}</div>}</section>)}
    </Card>
    </>}
  </div>
}
