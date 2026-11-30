import Link from "next/link";

export function Footer() {
  return (
    <footer className="mt-20 border-t border-brand-800 bg-brand-900 text-brand-100">
      <div className="mx-auto grid max-w-6xl gap-10 px-6 py-12 md:grid-cols-2 md:px-8">
        <div>
          <p className="font-display text-2xl tracking-tight text-white">KMS Desa Digital Indonesia</p>
          <p className="mt-3 max-w-md text-sm leading-relaxed text-brand-300">
            Ruang bersama untuk berbagi inovasi, potensi desa, dan teknologi yang bisa dipakai kembali.
          </p>
          <p className="mt-6 text-xs text-brand-400">Prototype edukatif. Data demo seluruhnya fiktif.</p>
        </div>
        <nav className="text-sm" aria-label="Navigasi bawah">
          <p className="eyebrow text-brand-400">Jelajahi</p>
          <div className="mt-4 grid grid-cols-2 gap-x-6 gap-y-3">
            <Link href="/innovations" className="border-b border-brand-700 pb-1 transition hover:border-accent-400 hover:text-accent-400">Katalog inovasi</Link>
            <Link href="/villages" className="border-b border-brand-700 pb-1 transition hover:border-accent-400 hover:text-accent-400">Desa digital</Link>
            <Link href="/innovators" className="border-b border-brand-700 pb-1 transition hover:border-accent-400 hover:text-accent-400">Inovator</Link>
            <Link href="/assessment" className="border-b border-brand-700 pb-1 transition hover:border-accent-400 hover:text-accent-400">Assessment</Link>
          </div>
          <details className="mt-8 text-xs text-brand-400">
            <summary className="cursor-pointer font-semibold text-brand-200">Akun demo</summary>
            <ul className="mt-3 space-y-1 font-mono leading-relaxed">
              <li>admin@digidesa.id / admin123</li>
              <li>inovator@tani.id / inovator123</li>
              <li>desa@petir.id / desa123</li>
              <li>kementerian@digidesa.id / kementerian123</li>
            </ul>
          </details>
        </nav>
      </div>
    </footer>
  );
}
