import Link from "next/link";
import type { InnovationFull } from "@/server/store";
import { CategoryBand, IconArrow, IconHome, IconUsers, categoryChip } from "./icons";
import { Badge } from "./ui";

export function InnovationCard({ item }: { item: InnovationFull }) {
  return (
    <Link
      href={`/innovations/${item.slug}`}
      className="group flex h-full flex-col border-t-2 border-brand-800 bg-white transition duration-200 hover:-translate-y-1 active:translate-y-0"
    >
      <CategoryBand slug={item.categorySlug} className="h-16" />
      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-center justify-between gap-2">
          <span className={`rounded-sm px-2 py-0.5 text-[11px] font-semibold ${categoryChip(item.categorySlug)}`}>{item.categoryName}</span>
          <Badge status={item.status} />
        </div>
        <h3 className="mt-3 font-display text-xl leading-tight tracking-tight text-brand-900">{item.title}</h3>
        <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-brand-500">{item.shortDescription}</p>
        <p className="mt-auto flex items-center justify-between gap-2 border-t border-brand-100 pt-3 text-xs text-brand-400">
          <span className="truncate">{item.innovatorName} · <span className="num">{item.claimCount}</span> adopsi</span>
          <IconArrow className="h-4 w-4 shrink-0 text-brand-500 transition group-hover:translate-x-1 group-hover:text-accent-500" />
        </p>
      </div>
    </Link>
  );
}

export function VillageCard({ v }: { v: { id: string; name: string; regency: string; province: string; description?: string | null; claimCount?: number } }) {
  return (
    <Link href={`/villages/${v.id}`} className="group flex h-full flex-col border-t border-brand-300 bg-white p-5 transition duration-200 hover:border-accent-500 hover:-translate-y-1 active:translate-y-0">
      <p className="grid h-10 w-10 place-items-center rounded-md border border-brand-200 text-brand-700">
        <IconHome className="h-5 w-5" />
      </p>
      <h3 className="mt-4 font-display text-xl tracking-tight text-brand-900 group-hover:text-accent-500">{v.name}</h3>
      <p className="text-sm text-brand-500">{v.regency}, {v.province}</p>
      {v.description && <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-brand-500">{v.description}</p>}
      {!!v.claimCount && <p className="num mt-auto border-t border-brand-100 pt-3 text-xs font-semibold text-brand-700">{v.claimCount} inovasi diadopsi</p>}
    </Link>
  );
}

export function InnovatorCard({ n }: { n: { id: string; name: string; organization?: string | null; location?: string | null; innovationCount?: number } }) {
  return (
    <Link href={`/innovators/${n.id}`} className="group flex h-full flex-col border-t border-brand-300 bg-white p-5 transition duration-200 hover:border-accent-500 hover:-translate-y-1 active:translate-y-0">
      <p className="grid h-10 w-10 place-items-center rounded-md border border-brand-200 text-brand-700">
        <IconUsers className="h-5 w-5" />
      </p>
      <h3 className="mt-4 font-display text-xl tracking-tight text-brand-900 group-hover:text-accent-500">{n.name}</h3>
      {n.organization && <p className="text-sm font-medium text-brand-700">{n.organization}</p>}
      <p className="num mt-auto border-t border-brand-100 pt-3 text-xs text-brand-400">{n.location ?? ""}{n.innovationCount != null ? ` · ${n.innovationCount} inovasi tayang` : ""}</p>
    </Link>
  );
}
