import Link from "next/link";
import { IconInbox } from "./icons";
import { cn, statusLabel } from "@/lib/utils";

// Badge status DATA. Nilainya berasal dari field `status` di database,
// bukan dari konversi status jawaban RAG.
export function Badge({ status, className }: { status: string; className?: string }) {
  const color =
    status === "PUBLISHED" || status === "APPROVED" ? "bg-brand-100 text-brand-800"
    : ["SUBMITTED", "PENDING", "UNDER_REVIEW", "REVIEWING"].includes(status) ? "bg-accent-400/15 text-accent-500"
    : status === "REJECTED" ? "bg-[#f3ddd6] text-[#833c2b]"
    : status === "REVISION_REQUIRED" ? "bg-brand-200 text-brand-800"
    : "bg-brand-100 text-brand-600";
  return (
    <span
      title={`Status data dari database: ${status} (${statusLabel(status)})`}
      className={cn("inline-block rounded-sm px-2 py-0.5 text-[11px] font-semibold tracking-wide", color, className)}
    >
      {statusLabel(status)}
    </span>
  );
}

export function EmptyState({ title, hint, action }: { title: string; hint?: string; action?: React.ReactNode }) {
  return (
    <div className="border border-dashed border-brand-300 bg-white/60 px-6 py-12 text-center">
      <IconInbox className="mx-auto h-10 w-10 text-brand-400" />
      <p className="mt-2 font-semibold">{title}</p>
      {hint && <p className="mt-1 text-sm text-brand-500">{hint}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function ErrorState({ message, retry }: { message?: string; retry?: () => void }) {
  return (
    <div className="border border-[#e3c4bb] bg-[#faf0ed] px-6 py-10 text-center">
      <p className="font-semibold text-[#833c2b]">{message ?? "Data gagal dimuat. Coba lagi."}</p>
      {retry && <button onClick={retry} className="mt-3 rounded-md bg-[#833c2b] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#6c3022] active:translate-y-px">Coba lagi</button>}
    </div>
  );
}

export function Stat({ label, value, href }: { label: string; value: number | string; href?: string }) {
  const inner = (
    <div className="border-t-2 border-brand-800 bg-transparent p-5">
      <p className="num font-display text-4xl leading-none text-brand-900">{value}</p>
      <p className="mt-2 text-sm text-brand-500">{label}</p>
    </div>
  );
  return href ? <Link href={href}>{inner}</Link> : inner;
}

export function SectionTitle({ title, desc, href, linkLabel }: { title: string; desc?: string; href?: string; linkLabel?: string }) {
  return (
    <div className="mb-6 flex items-end justify-between gap-4">
      <div>
        <p className="mb-2 h-px w-12 bg-accent-500" aria-hidden />
        <h2 className="font-display text-2xl tracking-tight text-brand-900 md:text-3xl">{title}</h2>
        {desc && <p className="mt-1 text-sm text-brand-500">{desc}</p>}
      </div>
      {href && <Link href={href} className="shrink-0 border-b border-brand-300 pb-0.5 text-sm font-semibold text-brand-700 transition hover:border-accent-500 hover:text-accent-500">{linkLabel ?? "Lihat semua"}</Link>}
    </div>
  );
}

export function Pagination({ page, totalPages, href }: { page: number; totalPages: number; href: (p: number) => string }) {
  if (totalPages <= 1) return null;
  return (
    <nav className="flex items-center justify-center gap-2 text-sm" aria-label="Pagination">
      {page > 1 && <Link href={href(page - 1)} className="rounded-lg border px-3 py-1.5 hover:bg-white">← Sebelumnya</Link>}
      <span>Halaman {page} / {totalPages}</span>
      {page < totalPages && <Link href={href(page + 1)} className="rounded-lg border px-3 py-1.5 hover:bg-white">Berikutnya →</Link>}
    </nav>
  );
}

export function Field({ label, children, error }: { label: string; children: React.ReactNode; error?: string }) {  return (
    <label className="block">
      <span className="mb-1 block text-sm font-semibold">{label}</span>
      {children}
      {error && <span className="mt-1 block text-xs text-[#833c2b]">{error}</span>}
    </label>
  );
}

export const inputCls = "w-full rounded-md border border-brand-300 bg-white px-3 py-2.5 text-sm outline-none transition focus:border-brand-700 focus:ring-2 focus:ring-brand-200 placeholder:text-brand-400";
export const btnPrimary = "rounded-md bg-brand-900 px-4 py-2.5 text-sm font-semibold text-white transition duration-200 hover:bg-brand-700 active:translate-y-px disabled:opacity-50";
export const btnGhost = "rounded-md border border-brand-300 px-4 py-2.5 text-sm font-semibold transition duration-200 hover:border-brand-500 hover:bg-brand-100 active:translate-y-px";
