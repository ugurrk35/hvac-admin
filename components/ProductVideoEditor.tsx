"use client";
import { parseYoutubeVideoUrl } from "@/lib/youtube-video";

export function ProductVideoEditor({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const invalid = parseYoutubeVideoUrl(value) === undefined;
  return <section className="space-y-2 rounded-xl border p-4" aria-labelledby="product-video-title">
    <h3 id="product-video-title" className="font-semibold">Ürün videosu (isteğe bağlı)</h3>
    <label htmlFor="youtubeVideoUrl" className="block text-sm font-medium">YouTube video bağlantısı</label>
    <input id="youtubeVideoUrl" value={value} onChange={e => onChange(e.target.value)} autoComplete="off" inputMode="url"
      maxLength={2048} placeholder="https://www.youtube.com/watch?v=..." aria-invalid={invalid} aria-describedby="product-video-help"
      className="w-full rounded border p-2 text-sm" />
    <p id="product-video-help" className="text-xs text-muted-foreground">Yalnızca HTTPS YouTube izleme veya youtu.be bağlantısı. Video dosyası yüklenmez; boş bırakırsanız mağazada gösterilmez.</p>
    {invalid && <p className="text-sm text-red-700" role="alert">Geçerli bir YouTube video bağlantısı girin.</p>}
    {value && <button type="button" className="rounded border px-3 py-2 text-sm" onClick={() => onChange("")}>Video bağlantısını kaldır</button>}
  </section>;
}
