"use client";

import { useEffect, useState } from "react";
import { Plus, Save, Sparkles, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { fetchApi } from "@/lib/api";

type Option = {
  id?: number;
  label: string;
  priceAdjustment: number;
  isDefault: boolean;
};
type Group = {
  id?: number;
  code: string;
  label: string;
  isRequired: boolean;
  options: Option[];
};
type Location = {
  id?: number;
  city: string;
  district?: string | null;
  priceAdjustment: number;
};
type Package = {
  id: number;
  title: string;
  description: string;
  startingPrice: number;
  requiresExistingDevicePhoto: boolean;
  sortOrder: number;
  isActive: boolean;
  locations: Location[];
  groups: Group[];
};
const empty = (): Omit<Package, "id"> => ({
  title: "Kampanyalı satın al",
  description:
    "Montaj ve proje kapsamını seçin; kampanyalı toplamı anında görün.",
  startingPrice: 0,
  requiresExistingDevicePhoto: false,
  sortOrder: 0,
  isActive: true,
  locations: [{ city: "İstanbul", priceAdjustment: 0 }],
  groups: [
    {
      code: "montaj",
      label: "Montaj hizmeti",
      isRequired: true,
      options: [{ label: "Montaj dahil", priceAdjustment: 0, isDefault: true }],
    },
  ],
});

const combiChangePreset = (): Pick<Package, "title" | "description" | "requiresExistingDevicePhoto" | "locations" | "groups"> => ({
  title: "Standart Kombi Değişimi",
  description: "Mevcut cihaz ve montaj ihtiyaçlarını seçin; her kalemin fiyat etkisini canlı olarak görün.",
  requiresExistingDevicePhoto: true,
  locations: [
    { city: "İstanbul", priceAdjustment: 0 },
    { city: "Kocaeli", priceAdjustment: 2000 },
    { city: "Rize", priceAdjustment: 7500 },
  ],
  groups: [
    { code: "kombi_durumu", label: "Kombi durumu", isRequired: true, options: [{ label: "Eski Kombim Alınsın", priceAdjustment: -2500, isDefault: false }, { label: "Eski Kombim Alınmasın", priceAdjustment: 0, isDefault: true }] },
    { code: "montaj_hizmeti", label: "Montaj hizmeti", isRequired: true, options: [{ label: "Montaj Dahil Olsun", priceAdjustment: 5000, isDefault: false }] },
    { code: "montaj_malzemesi", label: "Montaj malzemesi", isRequired: false, options: [{ label: "Montaj Malzemesi İstiyorum", priceAdjustment: 1750, isDefault: false }, { label: "Montaj Malzemesi İstemiyorum", priceAdjustment: 0, isDefault: true }] },
    { code: "yogusma_gideri", label: "Yoğuşma gideri", isRequired: false, options: [{ label: "Yoğuşma Gideri Yapılsın", priceAdjustment: 650, isDefault: false }, { label: "Yoğuşma Gideri Yapılmasın", priceAdjustment: 0, isDefault: true }] },
    { code: "projelendirme", label: "Projelendirme hizmeti", isRequired: false, options: [{ label: "Yeni Proje Çizilsin", priceAdjustment: 5500, isDefault: false }, { label: "Değişim Projesi Çizilsin", priceAdjustment: 4500, isDefault: false }, { label: "Proje İstemiyorum", priceAdjustment: 0, isDefault: true }] },
    { code: "sayac_montaji", label: "Sayaç montajı", isRequired: false, options: [{ label: "Sayaç Temini ve Montajı", priceAdjustment: 1750, isDefault: false }, { label: "Sayaç Montajı İstemiyorum", priceAdjustment: 0, isDefault: true }] },
    { code: "flex_montaji", label: "Flex ve montajı", isRequired: false, options: [{ label: "Ocak Flexi ve Montajı", priceAdjustment: 400, isDefault: false }, { label: "Flex İstemiyorum", priceAdjustment: 0, isDefault: true }] },
    { code: "kombi_dolabi", label: "Kombi dolabı ve montajı", isRequired: false, options: [{ label: "Kombi Dolabı ve Montajı", priceAdjustment: 3000, isDefault: false }, { label: "Kombi Dolabı İstemiyorum", priceAdjustment: 0, isDefault: true }] },
    { code: "ek_baca", label: "Ek baca", isRequired: false, options: [{ label: "50 cm Ek Baca 1 Adet ve Montajı", priceAdjustment: 1200, isDefault: false }, { label: "50 cm Ek Baca 2 Adet ve Montajı", priceAdjustment: 2200, isDefault: false }, { label: "50 cm Ek Baca 3 Adet ve Montajı", priceAdjustment: 3300, isDefault: false }, { label: "50 cm Ek Baca 4 Adet ve Montajı", priceAdjustment: 4300, isDefault: false }, { label: "100 cm Ek Baca 1 Adet ve Montajı", priceAdjustment: 1600, isDefault: false }, { label: "100 cm Ek Baca 2 Adet ve Montajı", priceAdjustment: 3000, isDefault: false }, { label: "100 cm Ek Baca 3 Adet ve Montajı", priceAdjustment: 4500, isDefault: false }, { label: "100 cm Ek Baca 4 Adet ve Montajı", priceAdjustment: 5500, isDefault: false }, { label: "Ek Baca İstemiyorum", priceAdjustment: 0, isDefault: true }] },
    { code: "ek_dirsek", label: "Ek dirsek", isRequired: false, options: [{ label: "Dirsek 45 1 Adet ve Montajı", priceAdjustment: 1500, isDefault: false }, { label: "Dirsek 45 2 Adet ve Montajı", priceAdjustment: 2800, isDefault: false }, { label: "Dirsek 45 3 Adet ve Montajı", priceAdjustment: 4200, isDefault: false }, { label: "Dirsek 90 1 Adet ve Montajı", priceAdjustment: 1500, isDefault: false }, { label: "Dirsek 90 2 Adet ve Montajı", priceAdjustment: 2800, isDefault: false }, { label: "Dirsek 90 3 Adet ve Montajı", priceAdjustment: 4200, isDefault: false }, { label: "Ek Dirsek İstemiyorum", priceAdjustment: 0, isDefault: true }] },
    { code: "kollektor", label: "Kollektör takımı ve montajı", isRequired: false, options: [{ label: "4'lü Kollektör Takım ve Montajı", priceAdjustment: 3600, isDefault: false }, { label: "5'li Kollektör Takım ve Montajı", priceAdjustment: 4080, isDefault: false }, { label: "6'lı Kollektör Takım ve Montajı", priceAdjustment: 4320, isDefault: false }, { label: "7'li Kollektör Takım ve Montajı", priceAdjustment: 5400, isDefault: false }, { label: "8'li Kollektör Takım ve Montajı", priceAdjustment: 5820, isDefault: false }, { label: "9'lu Kollektör Takım ve Montajı", priceAdjustment: 6480, isDefault: false }, { label: "10'lu Kollektör Takım ve Montajı", priceAdjustment: 7140, isDefault: false }, { label: "Kollektör İstemiyorum", priceAdjustment: 0, isDefault: true }] },
    { code: "petek_temizligi", label: "Petek temizliği", isRequired: false, options: [{ label: "Petek Temizleme Hizmeti İstiyorum", priceAdjustment: 5500, isDefault: false }, { label: "Petek İstemiyorum", priceAdjustment: 0, isDefault: true }] },
    { code: "selenoid_vana", label: "Selenoid vana ve montajı", isRequired: false, options: [{ label: "Selenoid Vana ve Montajı Yapılsın", priceAdjustment: 1800, isDefault: false }, { label: "İstemiyorum", priceAdjustment: 0, isDefault: true }] },
    { code: "alarm", label: "Alarm cihazı ve montajı", isRequired: false, options: [{ label: "Alarm Cihazı ve Montajı Yapılsın", priceAdjustment: 900, isDefault: false }, { label: "İstemiyorum", priceAdjustment: 0, isDefault: true }] },
  ],
});

export default function ProductCampaignsPage() {
  const [items, setItems] = useState<Package[]>([]),
    [form, setForm] = useState<Omit<Package, "id">>(empty()),
    [editing, setEditing] = useState<number | null>(null),
    [message, setMessage] = useState("");
  const load = async () => {
    const list = await fetchApi<{ data: Package[] }>("/admin/product-campaigns");
    setItems(list.data ?? []);
  };
  useEffect(() => {
    let active = true;
    void fetchApi<{ data: Package[] }>("/admin/product-campaigns").then(list => {
      if (active) setItems(list.data ?? []);
    }).catch(() => { if (active) setMessage("Paketler yüklenemedi."); });
    return () => { active = false; };
  }, []);
  const save = async () => {
    try {
      await fetchApi(
        editing
          ? `/admin/product-campaigns/${editing}`
          : "/admin/product-campaigns",
        { method: editing ? "PUT" : "POST", body: JSON.stringify(form) },
      );
      setForm(empty());
      setEditing(null);
      setMessage("Paket kaydedildi.");
      await load();
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Paket kaydedilemedi.");
    }
  };
  const edit = (item: Package) => {
    const { id, ...data } = item;
    setEditing(id);
    setForm(data);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };
  const remove = async (id: number) => {
    if (!confirm("Paket kaldırılsın mı?")) return;
    await fetchApi(`/admin/product-campaigns/${id}`, { method: "DELETE" });
    await load();
  };
  const updateGroup = (index: number, group: Group) =>
    setForm((v) => ({
      ...v,
      groups: v.groups.map((x, i) => (i === index ? group : x)),
    }));
  return (
    <div className="mx-auto max-w-7xl space-y-6 pb-10">
      <div className="rounded-2xl bg-slate-950 p-7 text-white">
        <p className="text-sm text-blue-200">Kombi kampanya yapılandırması</p>
        <h1 className="mt-1 text-3xl font-bold">Montaj paketleri</h1>
        <p className="mt-2 text-sm text-slate-300">
          Ürün bağımsız şehir, montaj ve ek hizmet fiyatlarını yönetin. Müşteri ürün sayfasında paketi seçer.
        </p>
      </div>
      {message && (
        <p className="rounded-md bg-blue-50 p-3 text-sm text-blue-900">
          {message}
        </p>
      )}
      <Card className="space-y-5 p-5">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold">
            {editing ? "Paketi düzenle" : "Yeni paket"}
          </h2>
          <Button
            variant="outline"
            onClick={() => {
              setEditing(null);
              setForm(empty());
            }}
          >
            <Plus className="mr-2 size-4" />
            Yeni paket
          </Button>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4">
          <div><b className="text-sm text-amber-950">Hazır kombi değişim lookup’ları</b><p className="mt-1 text-xs text-amber-800">Ekranınızdaki tüm seçim gruplarını, fiyat farklarıyla birlikte forma doldurur. Sonrasında istediğiniz satırı düzenleyebilirsiniz.</p></div>
          <Button type="button" variant="outline" className="border-amber-300 bg-white" onClick={() => setForm((current) => ({ ...current, ...combiChangePreset() }))}><Sparkles className="mr-2 size-4" />Standart kombi değişimi</Button>
        </div>
        <div className="grid gap-3 md:grid-cols-2">
          <label>
            Başlık
            <Input
              className="mt-1"
              value={form.title}
              onChange={(e) =>
                setForm((v) => ({ ...v, title: e.target.value }))
              }
            />
          </label>
          <label>
            Başlangıç fiyatı
            <Input
              className="mt-1"
              type="number"
              value={form.startingPrice}
              onChange={(e) =>
                setForm((v) => ({
                  ...v,
                  startingPrice: Number(e.target.value),
                }))
              }
            />
          </label>
        </div>
        <label className="block">
          Açıklama
          <textarea
            className="mt-1 min-h-20 w-full rounded-md border p-3 text-sm"
            value={form.description}
            onChange={(e) =>
              setForm((v) => ({ ...v, description: e.target.value }))
            }
          />
        </label>
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={form.isActive}
            onChange={(e) =>
              setForm((v) => ({ ...v, isActive: e.target.checked }))
            }
          />{" "}
          Aktif
        </label>
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={form.requiresExistingDevicePhoto}
            onChange={(e) =>
              setForm((v) => ({ ...v, requiresExistingDevicePhoto: e.target.checked }))
            }
          />{" "}
          Eski cihaz fotoğrafı zorunlu
        </label>
        <section className="space-y-3 rounded-lg bg-slate-50 p-4">
          <div className="flex justify-between">
            <h3 className="font-semibold">Montaj fiyatı: şehir / ilçe</h3>
            <Button
              size="sm"
              variant="outline"
              onClick={() =>
                setForm((v) => ({
                  ...v,
                  locations: [...v.locations, { city: "", priceAdjustment: 0 }],
                }))
              }
            >
              Ekle
            </Button>
          </div>
          <p className="text-sm text-slate-600">İlçe boşsa fiyat il geneli için geçerlidir. Belirli ilçeye ait satır, il geneli fiyatının yerine geçer. İl geneli satırı yoksa yalnızca tanımlı ilçeler sipariş verebilir.</p>
          {form.locations.map((location, index) => (
            <div className="grid gap-2 md:grid-cols-4" key={index}>
              <Input
                placeholder="İl" aria-label="Montaj ili" maxLength={100}
                value={location.city}
                onChange={(e) =>
                  setForm((v) => ({
                    ...v,
                    locations: v.locations.map((x, i) =>
                      i === index ? { ...x, city: e.target.value } : x,
                    ),
                  }))
                }
              />
              <Input
                placeholder="İlçe (opsiyonel)" aria-label="Montaj ilçesi" maxLength={100}
                value={location.district ?? ""}
                onChange={(e) =>
                  setForm((v) => ({
                    ...v,
                    locations: v.locations.map((x, i) =>
                      i === index ? { ...x, district: e.target.value } : x,
                    ),
                  }))
                }
              />
              <Input
                type="number"
                placeholder="Fiyat farkı" aria-label="Montaj fiyat farkı" step="0.01"
                value={location.priceAdjustment}
                onChange={(e) =>
                  setForm((v) => ({
                    ...v,
                    locations: v.locations.map((x, i) =>
                      i === index
                        ? { ...x, priceAdjustment: Number(e.target.value) }
                        : x,
                    ),
                  }))
                }
              />
              <Button type="button" variant="outline" onClick={() => setForm(v => ({ ...v, locations: v.locations.filter((_, i) => i !== index) }))}>
                Lokasyonu kaldır
              </Button>
            </div>
          ))}
        </section>
        <section className="space-y-4">
          <div className="flex justify-between">
            <h3 className="font-semibold">Hizmet lookup’ları</h3>
            <Button
              size="sm"
              variant="outline"
              onClick={() =>
                setForm((v) => ({
                  ...v,
                  groups: [
                    ...v.groups,
                    {
                      code: "",
                      label: "",
                      isRequired: false,
                      options: [
                        { label: "", priceAdjustment: 0, isDefault: true },
                      ],
                    },
                  ],
                }))
              }
            >
              Grup ekle
            </Button>
          </div>
          {form.groups.map((group, index) => (
            <div className="space-y-3 rounded-lg border p-4" key={index}>
              <div className="grid gap-2 md:grid-cols-3">
                <Input
                  placeholder="Kod (örn. montaj)"
                  value={group.code}
                  onChange={(e) =>
                    updateGroup(index, { ...group, code: e.target.value })
                  }
                />
                <Input
                  placeholder="Alan başlığı"
                  value={group.label}
                  onChange={(e) =>
                    updateGroup(index, { ...group, label: e.target.value })
                  }
                />
                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={group.isRequired}
                    onChange={(e) =>
                      updateGroup(index, {
                        ...group,
                        isRequired: e.target.checked,
                      })
                    }
                  />{" "}
                  Zorunlu
                </label>
              </div>
              {group.options.map((option, optionIndex) => (
                <div
                  className="grid gap-2 md:grid-cols-[1fr_160px_auto]"
                  key={optionIndex}
                >
                  <Input
                    placeholder="Seçenek adı"
                    value={option.label}
                    onChange={(e) =>
                      updateGroup(index, {
                        ...group,
                        options: group.options.map((x, i) =>
                          i === optionIndex
                            ? { ...x, label: e.target.value }
                            : x,
                        ),
                      })
                    }
                  />
                  <Input
                    type="number"
                    placeholder="Fiyat farkı" aria-label="Montaj fiyat farkı" step="0.01"
                    value={option.priceAdjustment}
                    onChange={(e) =>
                      updateGroup(index, {
                        ...group,
                        options: group.options.map((x, i) =>
                          i === optionIndex
                            ? { ...x, priceAdjustment: Number(e.target.value) }
                            : x,
                        ),
                      })
                    }
                  />
                  <label className="flex items-center gap-2 text-sm">
                    <input
                      type="radio"
                      name={`default-${index}`}
                      checked={option.isDefault}
                      onChange={() =>
                        updateGroup(index, {
                          ...group,
                          options: group.options.map((x, i) => ({
                            ...x,
                            isDefault: i === optionIndex,
                          })),
                        })
                      }
                    />{" "}
                    Varsayılan
                  </label>
                </div>
              ))}
              <Button
                size="sm"
                variant="ghost"
                onClick={() =>
                  updateGroup(index, {
                    ...group,
                    options: [
                      ...group.options,
                      { label: "", priceAdjustment: 0, isDefault: false },
                    ],
                  })
                }
              >
                Seçenek ekle
              </Button>
            </div>
          ))}
        </section>
        <Button onClick={save}>
          <Save className="mr-2 size-4" />
          {editing ? "Kaydet" : "Paketi oluştur"}
        </Button>
      </Card>
      <Card className="overflow-hidden">
        <div className="border-b p-5 font-bold">Tanımlı paketler</div>
        <div className="divide-y">
          {items.length ? (
            items.map((item) => (
              <div
                className="flex items-center justify-between gap-4 p-5"
                key={item.id}
              >
                <div>
                  <b>{item.title}</b>
                  <p className="text-sm text-slate-500">
                    Paket bedeli: {item.startingPrice.toLocaleString("tr-TR")} TL ·{" "}
                    {item.locations.length} lokasyon · {item.groups.length}{" "}
                    hizmet alanı
                  </p>
                </div>
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => edit(item)}
                  >
                    Düzenle
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="text-red-600"
                    onClick={() => void remove(item.id)}
                  >
                    <Trash2 className="size-4" />
                  </Button>
                </div>
              </div>
            ))
          ) : (
            <p className="p-8 text-center text-sm text-slate-500">
              Henüz paket yok.
            </p>
          )}
        </div>
      </Card>
    </div>
  );
}
