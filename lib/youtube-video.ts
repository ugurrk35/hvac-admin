const idPattern = /^[A-Za-z0-9_-]{11}$/;
const watch = /^https:\/\/(?:www\.|m\.)?youtube\.com\/watch\?([A-Za-z0-9_=&.%-]+)$/i;
const share = /^https:\/\/youtu\.be\/([A-Za-z0-9_-]{11})(?:\?([A-Za-z0-9_=&.%-]+))?$/i;
const queryItem = /^[A-Za-z0-9_-]+=[A-Za-z0-9_.%-]*$/;
export function youtubeVideoUrl(id: unknown): string {
  return typeof id === "string" && id.length === 11 && idPattern.test(id) ? "https://www.youtube.com/watch?v=" + id : "";
}
// undefined=invalid; null=empty; string=canonical video ID
export function parseYoutubeVideoUrl(value: string): string | null | undefined {

  if (value.length > 2048 || /[^\x20-\x7e]/.test(value)) return undefined;
  if (!value.trim()) return null;
  const input = value.trim();
  const w = watch.exec(input), s = share.exec(input);
  if (!w && !s || w && !input.includes("/watch?")) return undefined;
  const query = w ? w[1] : s?.[2];
  const entries = query ? query.split("&") : [];
  if (entries.some(item => !queryItem.test(item))) return undefined;
  const video = entries.filter(item => /^v=/i.test(item));
  if (w) {
    if (video.length !== 1 || !video[0].startsWith("v=") || !idPattern.test(video[0].slice(2))) return undefined;
    return video[0].slice(2);
  }
  return video.length === 0 ? s?.[1] : undefined;
}
