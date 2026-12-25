"use client";

import { useEffect, useState } from "react";
import { useRouter, useParams } from "next/navigation";
import Image from "next/image";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import RichTextEditor from "@/components/RichTextEditor";
import { blogCategoriesApi, blogPostsApi, fetchApi, imagesApi } from "@/lib/api";

const configuredApiUrl = process.env.NEXT_PUBLIC_API_URL;
if (!configuredApiUrl) throw new Error("NEXT_PUBLIC_API_URL tanımlı değil.");
const API_ORIGIN = new URL(configuredApiUrl).origin;

type LookupCategory = {
  id: number;
  name: string;
};

type BlogPostDetail = {
  id: number;
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  publishDate: string;
  isPublished: boolean;
  isFeatured: boolean;
  blogCategoryId: number;
  blogCategoryName: string;
  images: { id: number; imageId: number; sortOrder: number; url: string }[];
  tags: { id: number; name: string }[];
  metaTitle: string;
  metaDescription: string;
  metaKeywords: string;
  ogTitle: string;
  ogDescription: string;
  ogImageUrl: string;
  canonicalUrl: string;
  schemaJson: string;
};

export default function BlogPostEditPage() {
  const router = useRouter();
  const params = useParams();
  const id = params?.id; // /blogs/edit/[id] gibi route kullanıyorsan buradan gelir

  const [post, setPost] = useState<BlogPostDetail | null>(null);
  const [categories, setCategories] = useState<LookupCategory[]>([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [relatedIds, setRelatedIds] = useState<string>("");
  const [relatedLoaded, setRelatedLoaded] = useState(false);
  const [relatedDirty, setRelatedDirty] = useState(false);
  const [imagesDirty, setImagesDirty] = useState(false);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    if (!id) return;
    let active = true;
    setPost(null);
    setMessage(null);
    setImagesDirty(false);
    setRelatedLoaded(false);
    setRelatedDirty(false);
    setRelatedIds("");
    (async () => {
      try {
        const data = await blogPostsApi.getDetail(String(id));
        if (!Array.isArray(data.images) || data.images.some(image => !image || !Number.isInteger(image.imageId) || image.imageId <= 0 || typeof image.url !== "string") || !Array.isArray(data.tags)) {
          throw new Error("Blog görsel ve etiket bilgileri alınamadı.");
        }
        if (active) setPost(data);
      } catch (err) {
        if (active) setMessage(err instanceof Error ? err.message : "Blog bilgileri yüklenemedi.");
      }
    })();
    fetchApi<Array<{ productId: number }>>(`admin/AdminBlog/posts/${id}/products`)
      .then(items => {
        if (!active || !Array.isArray(items) || items.some(item => !Number.isInteger(item.productId) || item.productId <= 0)) return;
        setRelatedIds(items.map(item => item.productId).join(", "));
        setRelatedLoaded(true);
      })
      .catch(() => undefined);
    return () => { active = false; };
  }, [id]);

  // GET categories
  useEffect(() => {
    (async () => {
      try {
        const data = await blogCategoriesApi.getLookup();
        setCategories(data);
      } catch (e) {
      }
    })();
  }, []);

  const uploadCover = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || !post || uploading || loading) return;
    setUploading(true);
    try {
      const response = await imagesApi.uploadImage(file);
      const image = response.data;
      if (!image || !Number.isInteger(image.id) || !image.url) throw new Error("Görsel yüklenemedi.");
      setPost(current => current ? {
        ...current,
        images: [{ id: 0, imageId: image.id, sortOrder: 0, url: image.url }, ...current.images.slice(1).filter(item => item.imageId !== image.id)]
      } : current);
      setImagesDirty(true);
      setMessage("Yeni kapak kaydedilmeye hazır.");
    } catch {
      setMessage("Görsel yüklenemedi; mevcut kapak korunuyor.");
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!post || uploading || loading) return;

    setLoading(true);
    try {
      const dto = {
        title: post.title,
        slug: post.slug,
        excerpt: post.excerpt,
        content: post.content,
        blogCategoryId: post.blogCategoryId,
        publishDate: post.publishDate || new Date().toISOString(),
        isPublished: post.isPublished,
        isFeatured: post.isFeatured,
        ...(imagesDirty ? { replaceImages: true, imageIds: post.images.map(image => image.imageId) } : {}),
        metaTitle: post.metaTitle,
        metaDescription: post.metaDescription,
        metaKeywords: post.metaKeywords,
        ogTitle: post.ogTitle,
        ogDescription: post.ogDescription,
        ogImageUrl: post.ogImageUrl,
        canonicalUrl: post.canonicalUrl,
        schemaJson: post.schemaJson,
      };

      if (!id) return;
      await blogPostsApi.update(Number(id), dto);
      if (relatedLoaded && relatedDirty) {
        const productIds = relatedIds.trim() ? relatedIds.split(",").map(value => Number(value.trim())) : [];
        if (productIds.some(value => !Number.isInteger(value) || value <= 0)) throw new Error("Ürün ID'leri geçersiz.");
        await fetchApi(`admin/AdminBlog/posts/${id}/products`, {
          method: "PUT",
          body: JSON.stringify(productIds),
        });
      }
      setMessage("Blog yazısı başarıyla güncellendi");
      router.push("/blogs");
    } catch (err) {
      setMessage("Güncelleme başarısız");
    } finally {
      setLoading(false);
    }
  };
  if (!post && message) return <p role="alert">{message}</p>;
  if (!post) return <p>Yükleniyor...</p>;

  return (
    <div className="mx-auto">
      <Card>
        <CardHeader>
          <CardTitle>Blog Yazısı Düzenle</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="grid grid-cols-2 gap-6">
            {/* Sol sütun */}
            <div className="space-y-8">
              <div>
                <Label>Başlık</Label>
                <Input
                  value={post.title}
                  onChange={(e) => setPost({ ...post, title: e.target.value })}
                />
              </div>
              <div>
                <Label>İçerik</Label>
                <RichTextEditor
                  value={post.content}
                  onChange={(val) => setPost({ ...post, content: val })}
                />
              </div>
            </div>

            {/* Sağ sütun */}
            <div className="space-y-2">
              <div>
                <Label>Slug</Label>
                <Input
                  value={post.slug}
                  onChange={(e) => setPost({ ...post, slug: e.target.value })}
                />
              </div>
              <div>
                <Label>Bağlı ürünler</Label>
                <Input
                  value={relatedIds}
                  disabled={!relatedLoaded || loading}
                  onChange={(e) => { setRelatedIds(e.target.value); setRelatedDirty(true); }}
                  placeholder="Ürün ID'leri: 12, 25, 37"
                />
                <p className="mt-1 text-xs text-muted-foreground">
                  En fazla 12 ürün; blog detayında öneri kartı olarak
                  gösterilir.
                </p>
              </div>
              <div>
                <Label>Kategori</Label>
                <Select
                  value={post.blogCategoryId?.toString()}
                  onValueChange={(val) =>
                    setPost({ ...post, blogCategoryId: Number(val) })
                  }
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Kategori seçin" />
                  </SelectTrigger>
                  <SelectContent>
                    {categories.map((cat) => (
                      <SelectItem key={cat.id} value={cat.id.toString()}>
                        {cat.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Kısa Açıklama</Label>
                <Textarea
                  value={post.excerpt}
                  onChange={(e) =>
                    setPost({ ...post, excerpt: e.target.value })
                  }
                />
              </div>

              <details className="rounded-lg border border-slate-200 bg-slate-50 p-4">
                <summary className="cursor-pointer font-medium text-slate-900">SEO ve sosyal paylaşım</summary>
                <div className="mt-4 space-y-4">
                  <div>
                    <Label>Meta başlık</Label>
                    <Input value={post.metaTitle || ""} maxLength={60} onChange={(e) => setPost({ ...post, metaTitle: e.target.value })} />
                  </div>
                  <div>
                    <Label>Meta açıklama</Label>
                    <Textarea value={post.metaDescription || ""} maxLength={160} onChange={(e) => setPost({ ...post, metaDescription: e.target.value })} />
                  </div>
                  <div>
                    <Label>Meta anahtar kelimeler</Label>
                    <Input value={post.metaKeywords || ""} onChange={(e) => setPost({ ...post, metaKeywords: e.target.value })} />
                  </div>
                  <div>
                    <Label>Canonical URL</Label>
                    <Input type="url" value={post.canonicalUrl || ""} onChange={(e) => setPost({ ...post, canonicalUrl: e.target.value })} />
                  </div>
                  <div>
                    <Label>Open Graph başlık</Label>
                    <Input value={post.ogTitle || ""} maxLength={60} onChange={(e) => setPost({ ...post, ogTitle: e.target.value })} />
                  </div>
                  <div>
                    <Label>Open Graph açıklama</Label>
                    <Textarea value={post.ogDescription || ""} maxLength={160} onChange={(e) => setPost({ ...post, ogDescription: e.target.value })} />
                  </div>
                  <div>
                    <Label>Open Graph görsel URL</Label>
                    <Input type="url" value={post.ogImageUrl || ""} onChange={(e) => setPost({ ...post, ogImageUrl: e.target.value })} />
                  </div>
                </div>
              </details>

              <div className="space-y-2">
                <Label>Kapak görseli</Label>
                <Input type="file" accept="image/*" disabled={loading || uploading} onChange={uploadCover} />
                <p className="text-xs text-muted-foreground">Yeni kapak yükleyebilir, mevcut görseli kapak yapabilir veya açıkça kaldırabilirsiniz.</p>
                {post.images.map((image, index) => (
                  <div key={image.imageId} className="flex items-center gap-2">
                    <Image src={new URL(image.url, API_ORIGIN).href} alt={index === 0 ? "Kapak" : "Blog görseli"} width={80} height={80} className="rounded object-contain" />
                    {index === 0 ? <span>Kapak</span> : <Button type="button" disabled={uploading || loading} variant="outline" onClick={() => {
                      setPost({ ...post, images: [image, ...post.images.filter(item => item.imageId !== image.imageId)] });
                      setImagesDirty(true);
                    }}>Kapak yap</Button>}
                    <Button type="button" variant="destructive" disabled={uploading || loading} onClick={() => {
                      setPost({ ...post, images: post.images.filter(item => item.imageId !== image.imageId) });
                      setImagesDirty(true);
                    }}>Kaldır</Button>
                  </div>
                ))}
                <p className="text-sm">Etiketler: {post.tags.map(tag => tag.name).join(", ") || "Yok"}</p>
              </div>
              <div className="flex items-center gap-2">
                <Switch
                  checked={post.isPublished}
                  onCheckedChange={(val) =>
                    setPost({ ...post, isPublished: val })
                  }
                />
                <Label>Yayınlansın mı?</Label>
              </div>

              <Button type="submit" disabled={loading || uploading}>
                {loading ? "Güncelleniyor..." : "Güncelle"}
              </Button>
            </div>
          </form>

          {message && (
            <p className="mt-4 text-center text-blue-600">{message}</p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
