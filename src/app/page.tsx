import Link from "next/link";
import { InnovationCard, InnovatorCard, VillageCard } from "@/components/cards";
import { IconChart, IconCheck, IconSearch, IconSprout } from "@/components/icons";
import { SearchFilter } from "@/components/search-filter";
import { SectionTitle } from "@/components/ui";
import { listCategories, listInnovations, listInnovators, listVillages } from "@/server/store";

const STEPS = [
  { icon: IconSearch, title: "Jelajahi", desc: "Cari inovasi yang sudah diuji di desa lain." },
  { icon: IconCheck, title: "Ajukan", desc: "Kirim permintaan adopsi dan pantau statusnya." },
  { icon: IconChart, title: "Ukur", desc: "Nilai kesiapan digital dan lihat prioritasnya." },
];

export default async function Home() {
  const [featured, categories, villages, innovators] = await Promise.all([
    listInnovations({ publishedOnly: true, perPage: 6 }),
    listCategories(),
    listVillages(),
    listInnovators(),
  ]);
  const stats: [string, string][] = [
    [String(featured.total), "Inovasi tayang"],
    [String(villages.length), "Desa terdaftar"],
    [String(innovators.length), "Inovator aktif"],
    [String(categories.length), "Kategori fokus"],
  ];
  return (
    <div className="space-y-16 md:space-y-24">
      <section className="hero grain relative overflow-hidden border-b border-brand-800 bg-brand-900 text-brand-50">
        <div className="mx-auto grid max-w-6xl gap-12 px-6 py-14 md:grid-cols-12 md:px-8 md:py-20">
          <div className="md:col-span-7">
            <p className="eyebrow flex items-center gap-2 text-brand-300">
              <IconSprout className="h-4 w-4" /> Sistem manajemen pengetahuan desa
            </p>
            <h1 className="mt-5 max-w-3xl font-display text-4xl leading-[0.98] tracking-[-0.03em] md:text-6xl">
              Inovasi desa, <em className="text-accent-400">dalam jangkauan.</em>
            </h1>
            <p className="mt-6 max-w-xl text-base leading-relaxed text-brand-100">
              Temukan gagasan yang sudah diuji, ajukan adopsi untuk desamu, dan ukur kesiapan digital di satu tempat.
            </p>
            <form action="/innovations" method="get" className="mt-8 flex max-w-xl items-center gap-3 border-b border-brand-500 pb-2 transition focus-within:border-accent-400">
              <IconSearch className="h-5 w-5 shrink-0 text-brand-300" />
              <input name="q" placeholder="Cari irigasi, surat desa, kas…" className="w-full bg-transparent py-2 text-sm text-white outline-none placeholder:text-brand-300" aria-label="Cari inovasi" />
              <button className="shrink-0 rounded-md bg-accent-400 px-4 py-2 text-sm font-semibold text-brand-900 transition hover:bg-accent-500 active:translate-y-px">Cari</button>
            </form>
            <div className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-xs text-brand-200">
              {categories.slice(0, 5).map((c) => (
                <Link key={c.slug} href={`/innovations?category=${c.slug}`} className="border-b border-brand-600 pb-0.5 transition hover:border-accent-400 hover:text-accent-400">
                  {c.name}
                </Link>
              ))}
            </div>
          </div>
          <aside className="border-t border-brand-700 pt-6 md:col-span-5 md:border-l md:border-t-0 md:pl-10 md:pt-0">
            <p className="eyebrow text-brand-300">Ringkasan katalog</p>
            <dl className="mt-6 grid grid-cols-2 gap-x-6 gap-y-8">
              {stats.map(([v, l]) => (
                <div key={l}>
                  <dd className="num font-display text-4xl leading-none text-white">{v}</dd>
                  <dt className="mt-2 text-xs text-brand-300">{l}</dt>
                </div>
              ))}
            </dl>
            <p className="mt-10 font-display text-xl leading-snug text-brand-100">
              Data demo seluruhnya fiktif. Setiap jawaban chatbot menyertakan sumber yang bisa diperiksa.
            </p>
          </aside>
        </div>
      </section>

      <section className="mx-auto grid max-w-6xl gap-8 px-6 md:grid-cols-3 md:px-8">
        {STEPS.map((s, i) => (
          <div key={s.title} className={`border-t-2 border-brand-800 pt-5 ${i === 1 ? "md:mt-8" : ""} ${i === 2 ? "md:mt-16" : ""}`}>
            <div className="flex items-center justify-between">
              <p className="num font-display text-4xl text-accent-500">0{i + 1}</p>
              <s.icon className="h-5 w-5 text-brand-500" />
            </div>
            <h2 className="mt-4 font-display text-2xl tracking-tight text-brand-900">{s.title}</h2>
            <p className="mt-2 max-w-[34ch] text-sm leading-relaxed text-brand-500">{s.desc}</p>
          </div>
        ))}
      </section>

      <section className="mx-auto max-w-6xl px-6 md:px-8">
        <SectionTitle title="Inovasi unggulan" desc="Terbaru dan sudah ditinjau admin" href="/innovations" />
        <SearchFilter categories={categories} />
        <div className="mt-6 grid gap-5 md:grid-cols-12">
          {featured.items.map((i, idx) => {
            const spans = ["md:col-span-5", "md:col-span-4", "md:col-span-3", "md:col-span-3", "md:col-span-4", "md:col-span-5"];
            return (
              <div key={i.id} className={`h-full ${spans[idx % spans.length]}`}>
                <InnovationCard item={i} />
              </div>
            );
          })}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-6 md:px-8">
        <SectionTitle title="Kategori inovasi" desc="Sepuluh bidang fokus desa digital" />
        <div className="grid gap-x-8 md:grid-cols-2">
          {categories.map((c, idx) => (
            <Link key={c.slug} href={`/innovations?category=${c.slug}`} className="group flex items-baseline justify-between gap-4 border-b border-brand-200 py-3 transition hover:border-accent-500">
              <span className="text-sm font-semibold text-brand-800 group-hover:text-accent-500">{c.name}</span>
              <span className="num text-xs text-brand-400">0{idx + 1}</span>
            </Link>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-6 md:px-8">
        <SectionTitle title="Desa digital" desc="Profil dan daya adopsi desa" href="/villages" />
        <div className="grid gap-5 md:grid-cols-3">
          {villages.slice(0, 3).map((v) => <VillageCard key={v.id} v={v} />)}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-6 md:px-8">
        <SectionTitle title="Inovator" desc="Pengembang di balik inovasi" href="/innovators" />
        <div className="grid gap-5 md:grid-cols-3">
          {innovators.slice(0, 3).map((n) => <InnovatorCard key={n.id} n={n} />)}
        </div>
      </section>

      <section className="bg-brand-900 px-6 py-14 text-brand-50 md:px-8">
        <div className="mx-auto flex max-w-6xl flex-col gap-8 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="eyebrow text-accent-400">Assessment kesiapan digital</p>
            <h2 className="mt-4 max-w-2xl font-display text-3xl leading-tight tracking-tight md:text-4xl">Seberapa siap desamu menjalankan layanan digital?</h2>
            <p className="mt-3 max-w-xl text-sm text-brand-200">Tujuh pertanyaan, sekitar tiga menit. Hasilnya berupa skor, level, dan rekomendasi prioritas.</p>
          </div>
          <Link href="/assessment" className="shrink-0 rounded-md bg-accent-400 px-6 py-3 text-sm font-semibold text-brand-900 transition hover:bg-accent-500 active:translate-y-px">
            Mulai assessment
          </Link>
        </div>
      </section>
    </div>
  );
}
