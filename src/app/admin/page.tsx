import Link from "next/link";
import { redirect } from "next/navigation";
import { Charts } from "@/components/charts";
import { Badge, SectionTitle, Stat } from "@/components/ui";
import { auth } from "@/auth";
import { analytics, dashboardStats, listClaims, listInnovations, recentActivity } from "@/server/store";

export default async function AdminPage() {
  const session = await auth();
  const role = (session?.user as unknown as { role?: string } | undefined)?.role;
  if (!session?.user) redirect("/login?callbackUrl=/admin");
  if (role !== "ADMIN") redirect("/dashboard");
  const [stats, charts, activity, subs, claims] = await Promise.all([
    dashboardStats(), analytics(), recentActivity(),
    listInnovations({ perPage: 5 }), listClaims({}),
  ]);
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div><h1 className="font-display text-3xl tracking-tight text-brand-900">Dashboard admin</h1><p className="text-sm text-brand-500">Moderasi, analitik, dan laporan.</p></div>
        <div className="flex gap-2 text-sm">
          <Link href="/admin/innovations" className="rounded-md bg-brand-900 px-4 py-2 font-semibold text-brand-50 transition hover:bg-brand-700 active:translate-y-px">Moderasi inovasi</Link>
          <Link href="/admin/claims" className="rounded-md border border-brand-300 px-4 py-2 font-semibold transition hover:border-brand-500 hover:bg-brand-100 active:translate-y-px">Klaim ({stats.pendingClaims})</Link>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6">
        <Stat label="Desa" value={stats.villages} />
        <Stat label="Inovator" value={stats.innovators} />
        <Stat label="Inovasi" value={stats.innovations} />
        <Stat label="Tayang" value={stats.published} />
        <Stat label="Antre review" value={stats.pendingSub} href="/admin/innovations" />
        <Stat label="Klaim aktif" value={stats.pendingClaims} href="/admin/claims" />
      </div>
      <Charts byCategory={charts.byCategory} byStatus={charts.byStatus} claims={charts.claims} />
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="border-t border-brand-300 bg-white p-5">
          <SectionTitle title="Pengajuan terbaru" href="/admin/innovations" linkLabel="Moderasi" />
          <ul className="space-y-2 text-sm">
            {subs.items.map((i) => (
              <li key={i.id} className="flex items-center justify-between gap-2 border-b border-brand-100 pb-2">
                <span className="truncate">{i.title}</span><Badge status={i.status} />
              </li>
            ))}
          </ul>
        </div>
        <div className="border-t border-brand-300 bg-white p-5">
          <SectionTitle title="Klaim terbaru" href="/admin/claims" linkLabel="Tinjau" />
          <ul className="space-y-2 text-sm">
            {claims.slice(0, 5).map((c) => (
              <li key={c.id} className="flex items-center justify-between gap-2 border-b border-brand-100 pb-2">
                <span className="truncate">{c.villageName} → {c.innovationTitle}</span><Badge status={c.status} />
              </li>
            ))}
          </ul>
        </div>
      </div>
      {activity.length > 0 && (
        <div className="border-t border-brand-300 bg-white p-5 text-sm">
          <SectionTitle title="Log audit" desc="Aktivitas penting tercatat otomatis" />
          <ul className="space-y-1 text-brand-600">
            {activity.map((a) => <li key={a.id}>• {a.action} {a.entity} <span className="text-gray-400">({new Date(a.createdAt).toLocaleString("id-ID")})</span></li>)}
          </ul>
        </div>
      )}
    </div>
  );
}
