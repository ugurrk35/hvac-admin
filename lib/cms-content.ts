"use client"

import DOMPurify from "dompurify"

// Same narrow raster-media contract as the CMS backend. Relative upload paths
// are stored as canonical absolute URLs so the storefront and panel both render.
const MEDIA_ORIGIN = "https://api.kombiklimaburada.com"
const MEDIA_PATH = /^\/(?:api\/)?uploads\/images\/[a-zA-Z0-9_-]{1,150}\.(?:jpeg|jpg|png|webp)$/i

export function cmsImageUrl(source: string | null | undefined): string | null {
  if (!source?.trim()) return null
  let path = source.trim()
  if (path.toLowerCase().startsWith(MEDIA_ORIGIN + "/")) path = path.slice(MEDIA_ORIGIN.length)
  if (!MEDIA_PATH.test(path)) return null
  return MEDIA_ORIGIN + (path.toLowerCase().startsWith("/api/") ? path.slice(4) : path)
}

export function sanitizeCmsHtml(html: string): string {
  const sanitized = DOMPurify.sanitize(html, {
    ALLOWED_TAGS: ["a", "b", "blockquote", "br", "code", "details", "div", "em", "h1", "h2", "h3", "h4", "h5", "h6", "hr", "i", "img", "li", "ol", "p", "pre", "s", "span", "strong", "summary", "u", "ul"],
    ALLOWED_ATTR: ["href", "target", "rel", "src", "alt", "width", "height", "title"],
    ALLOW_DATA_ATTR: false,
  })
  const doc = new DOMParser().parseFromString(sanitized, "text/html")
  for (const image of doc.querySelectorAll("img")) {
    const url = cmsImageUrl(image.getAttribute("src"))
    if (!url) { image.remove(); continue }
    image.setAttribute("src", url)
    for (const attr of ["width", "height"]) {
      const raw = image.getAttribute(attr)
      if (raw !== null && (!/^\d+$/.test(raw) || Number(raw) < 1 || Number(raw) > 4096)) image.removeAttribute(attr)
    }
  }
  for (const element of doc.querySelectorAll("[src]:not(img),[width]:not(img),[height]:not(img)")) {
    for (const attr of ["src", "width", "height"]) element.removeAttribute(attr)
  }
  for (const link of doc.querySelectorAll('a[target="_blank"]')) link.setAttribute("rel", "noopener noreferrer")
  return doc.body.innerHTML
}
