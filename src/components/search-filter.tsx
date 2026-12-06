"use client";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { filterHref } from "@/lib/search";
import { inputCls } from "./ui";

function FilterInner({ categories }: { categories: { slug: string; name: string }[] }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const currentQ = params.get("q") ?? "";
  const [q, setQ] = useState(currentQ);

  useEffect(() => {
    // Tidak ada yang berubah → jangan navigasi (mencegah fetch RSC ganda).
    if (q === currentQ) return;
    const t = setTimeout(() => {
      router.replace(filterHref(pathname, params, { q }));
    }, 400);
    return () => clearTimeout(t);
  }, [q, currentQ, pathname, router, params]);

  const set = (k: string, v: string) => {
    router.replace(filterHref(pathname, params, { [k]: v }));
  };

  return (
    <div className="flex flex-col gap-3 border-t border-brand-300 bg-white/70 p-4 md:flex-row">
      <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Cari inovasi, inovator, masalah desa…" className={inputCls} aria-label="Cari inovasi" />
      <select defaultValue={params.get("category") ?? ""} onChange={(e) => set("category", e.target.value)} className={inputCls + " md:max-w-64"} aria-label="Filter kategori">
        <option value="">Semua kategori</option>
        {categories.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}
      </select>
      <select defaultValue={params.get("sort") ?? "newest"} onChange={(e) => set("sort", e.target.value)} className={inputCls + " md:max-w-44"} aria-label="Urutkan">
        <option value="newest">Terbaru</option>
        <option value="oldest">Terlama</option>
        <option value="title">Judul A–Z</option>
      </select>
    </div>
  );
}

export function SearchFilter(props: { categories: { slug: string; name: string }[] }) {
  return <Suspense><FilterInner {...props} /></Suspense>;
}
