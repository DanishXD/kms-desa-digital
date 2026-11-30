import Link from "next/link";

export function Footer() {
  return (
    <footer className="mt-16 bg-brand-900 text-brand-100">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 md:grid-cols-3">
        <div>
          <p className="font-extrabold text-white">KMS Desa Digital Indonesia</p>
          <p className="mt-2 text-sm">Platform berbagi inovasi, potensi, dan teknologi untuk memajukan desa-desa Nusantara.</p>
        </div>
        <nav className="text-sm" aria-label="Footer">
          <p className="font-semibold text-white">Jelajahi</p>
          <ul className="mt-2 space-y-1">
            <li><Link href="/innovations" className="hover:underline">Katalog Inovasi</Link></li>
            <li><Link href="/villages" className="hover:underline">Desa Digital</Link></li>
            <li><Link href="/innovators" className="hover:underline">Inovator</Link></li>
            <li><Link href="/assessment" className="hover:underline">Assessment Kesiapan</Link></li>
          </ul>
        </nav>
        <div className="text-sm">
          <p className="font-semibold text-white">Akun demo</p>
          <ul className="mt-2 space-y-1 font-mono text-xs">
            <li>admin@digidesa.id / admin123</li>
            <li>inovator@tani.id / inovator123</li>
            <li>inovator@desa.id / inovator123</li>
            <li>inovator@irigasi.id / inovator123</li>
            <li>desa@petir.id / desa123</li>
            <li>desa@sembalun.id / desa123</li>
            <li>kementerian@digidesa.id / kementerian123</li>
          </ul>
        </div>
      </div>
      <p className="border-t border-white/10 py-4 text-center text-xs">Functional clone untuk tujuan edukasi (PPKBP) - terinspirasi konsep digidesa.tech.</p>
    </footer>
  );
}
