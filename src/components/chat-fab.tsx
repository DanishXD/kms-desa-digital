"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { IconChat, IconSend, IconX } from "./icons";
import { CHAT_DISCLAIMER, claimScopeNote, roleLabel, type ChatRole, type RagStatus } from "@/lib/rag";

interface Source {
  title: string;
  collection: string;
  href?: string;
  snippet: string;
}

interface RetrievalMeta {
  mode: "lexical-tfidf" | "deterministic-aggregate";
  threshold: number;
  topK: number;
  scanned: number;
  byCollection?: Record<string, number>;
}

interface Msg {
  from: "user" | "bot";
  text: string;
  status?: RagStatus;
  sources?: Source[];
  suggestions?: string[];
  scopeNote?: string;
  retrieval?: RetrievalMeta;
}

interface StoredChat {
  msgs?: Msg[];
  role?: ChatRole;
  userId?: string | null;
}

const QUICK = ["Irigasi hemat air", "Potensi Desa Petir", "Cara adopsi inovasi?"];

const WELCOME: Msg = {
  from: "bot",
  text: "Halo! Saya asisten RAG KMS Desa Digital. Tanya soal inovasi, profil desa, inovator, atau alur adopsi — saya sertakan sumbernya.",
};

const STORAGE_KEY = "kms-chat-v1";

const STATUS_BADGE: Record<RagStatus, { label: string; cls: string; help: string }> = {
  found: {
    label: "Sumber ditemukan",
    cls: "bg-brand-100 text-brand-800",
    help: "Ada node dengan skor retrieval ≥ 0,6. Jawaban disusun dari node tersebut dan sumbernya ditampilkan.",
  },
  limited: {
    label: "Informasi terbatas",
    cls: "bg-accent-400/15 text-accent-500",
    help: "Ada kemiripan di bawah ambang 0,6, atau pertanyaan agregasi belum didukung. Sistem tidak menyimpulkan jawaban.",
  },
  not_found: {
    label: "Tidak ditemukan",
    cls: "bg-brand-100 text-brand-500",
    help: "Tidak ada node di korpus yang cukup cocok dengan pertanyaan.",
  },
  out_of_scope: {
    label: "Di luar cakupan",
    cls: "bg-brand-100 text-brand-500",
    help: "Pertanyaan berada di luar domain KMS (mis. cuaca, medis, saham).",
  },
  needs_permission: {
    label: "Akses dibatasi",
    cls: "bg-[#f3ddd6] text-[#833c2b]",
    help: "Sumber relevan ditemukan, tetapi role Anda tidak berhak atas data itu (mis. pengajuan desa lain).",
  },
  needs_clarification: {
    label: "Butuh klarifikasi",
    cls: "bg-brand-200 text-brand-800",
    help: "Pertanyaan terlalu umum atau kosong sehingga perlu dipersempit.",
  },
};

const STATUS_ORDER: RagStatus[] = [
  "found",
  "limited",
  "not_found",
  "out_of_scope",
  "needs_permission",
  "needs_clarification",
];

const COLLECTION_LABEL: Record<string, string> = {
  innovations: "inovasi",
  villages: "profil desa",
  innovators: "inovator",
  claims: "pengajuan",
  documents: "dokumen pendukung",
};

function retrievalLabel(r: RetrievalMeta): string {
  if (r.mode === "deterministic-aggregate") return `Dihitung dari ${r.scanned} entri data`;
  return `TF-IDF · ambang ${String(r.threshold).replace(".", ",")} · top-${r.topK} · ${r.scanned} node`;
}

export function ChatFab() {
  const [open, setOpen] = useState(false);
  const [msgs, setMsgs] = useState<Msg[]>([WELCOME]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [role, setRole] = useState<ChatRole | null>(null);
  const [userId, setUserId] = useState<string | null>(null);
  const [showHelp, setShowHelp] = useState(false);
  const hasRestored = useRef(false);
  const boxRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const pathname = usePathname();

  // Role untuk header diambil dari sesi server. Efek dijalankan ulang saat
  // navigasi (mis. login/logout) agar label sesi tidak tertinggal. Setelah
  // pesan pertama, respons POST juga memperbarui role bila sesi berubah.
  // Riwayat dibuang bila akun yang login berbeda dari pemilik riwayat.
  useEffect(() => {
    let cancelled = false;
    fetch("/api/chat", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => {
        if (cancelled || !j) return;
        const nextRole = (j.role as ChatRole) ?? null;
        const nextUserId = typeof j.userId === "string" ? j.userId : null;
        setRole(nextRole);
        setUserId(nextUserId);
        if (!hasRestored.current) return;
        try {
          const raw = sessionStorage.getItem(STORAGE_KEY);
          const saved = raw ? (JSON.parse(raw) as StoredChat) : null;
          const roleChanged = !!saved?.role && !!nextRole && saved.role !== nextRole;
          const userChanged = !!saved?.userId && !!nextUserId && saved.userId !== nextUserId;
          if (roleChanged || userChanged) {
            setMsgs([WELCOME]);
            sessionStorage.removeItem(STORAGE_KEY);
          }
        } catch {
          // Abaikan storage rusak.
        }
      })
      .catch(() => null);
    return () => {
      cancelled = true;
    };
  }, [pathname]);

  // sessionStorage dipilih agar riwayat (yang bisa memuat pengajuan) hilang
  // saat tab ditutup. Penulisan dilewati sampai panel pertama kali dibuka agar
  // state awal tidak menimpa riwayat yang tersimpan.
  useEffect(() => {
    if (!hasRestored.current && !open && msgs.length <= 1) return;
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify({ msgs, role, userId }));
    } catch {
      // Storage penuh atau diblokir: tidak mengganggu percakapan.
    }
  }, [msgs, open, role, userId]);

  // Pulihkan riwayat saat panel dibuka (event handler, bukan effect), supaya
  // tidak ada setState sinkron di dalam effect.
  const closeChat = () => {
    setOpen(false);
    // Kembalikan fokus ke tombol pembuka agar navigasi keyboard tidak hilang.
    toggleRef.current?.focus();
  };

  const toggleChat = () => {
    if (open) {
      closeChat();
      return;
    }
    if (!hasRestored.current) {
      hasRestored.current = true;
      try {
        const raw = sessionStorage.getItem(STORAGE_KEY);
        if (raw) {
          const saved = JSON.parse(raw) as StoredChat;
          const roleMismatch = !!saved.role && !!role && saved.role !== role;
          const userMismatch = !!saved.userId && !!userId && saved.userId !== userId;
          if (Array.isArray(saved.msgs) && saved.msgs.length > 0 && !roleMismatch && !userMismatch) {
            setMsgs(saved.msgs);
          } else if (roleMismatch || userMismatch) {
            sessionStorage.removeItem(STORAGE_KEY);
          }
        }
      } catch {
        // Abaikan storage rusak/penuh; chat tetap berjalan tanpa persistensi.
      }
    }
    setOpen(true);
  };

  useEffect(() => {
    if (!open) return;
    const box = boxRef.current;
    if (box) requestAnimationFrame(() => box.scrollTo({ top: box.scrollHeight }));
    // Fokus masuk ke input saat dialog dibuka (bukan tertinggal di tombol).
    requestAnimationFrame(() => inputRef.current?.focus());
  }, [open, msgs, loading, showHelp]);

  // Escape menutup dialog dan Tab berputar di dalam panel (focus trap).
  const onPanelKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "Escape") {
      e.stopPropagation();
      closeChat();
      return;
    }
    if (e.key !== "Tab") return;
    const nodes = panelRef.current?.querySelectorAll<HTMLElement>(
      'a[href], button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])',
    );
    if (!nodes || nodes.length === 0) return;
    const first = nodes[0];
    const last = nodes[nodes.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  };

  const send = async (text: string) => {
    const q = text.trim();
    if (!q || loading) return;
    const history = msgs.slice(-6).map((m) => ({ from: m.from, text: m.text }));
    setMsgs((m) => [...m, { from: "user", text: q }]);
    setInput("");
    setLoading(true);
    try {
      const r = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: q, history }),
      });
      const j = await r.json();
      if (j?.role) setRole(j.role as ChatRole);
      if (j && "userId" in j) setUserId(typeof j.userId === "string" ? j.userId : null);
      setMsgs((m) => [...m, {
        from: "bot",
        text: j.reply ?? j.answer ?? j.error ?? "…",
        status: j.status as RagStatus | undefined,
        sources: Array.isArray(j.sources) ? j.sources : [],
        suggestions: Array.isArray(j.suggestions) ? j.suggestions : [],
        scopeNote: j.scopeNote,
        retrieval: j.retrieval as RetrievalMeta | undefined,
      }]);
    } catch {
      setMsgs((m) => [...m, { from: "bot", text: "Gangguan koneksi. Coba lagi.", status: "not_found" }]);
    }
    setLoading(false);
  };

  const clear = () => {
    setMsgs([WELCOME]);
    setInput("");
    try {
      sessionStorage.removeItem(STORAGE_KEY);
    } catch {
      // Abaikan.
    }
  };

  return (
    <>
      <button
        type="button"
        ref={toggleRef}
        onClick={toggleChat}
        aria-label={open ? "Tutup chatbot asisten desa" : "Buka chatbot asisten desa"}
        aria-expanded={open}
        className="chat-fab-toggle fixed z-50 grid h-14 w-14 place-items-center rounded-full bg-brand-900 text-brand-50 shadow-lg ring-1 ring-brand-700 transition hover:bg-brand-700 active:scale-95"
      >
        {open ? <IconX className="h-6 w-6" /> : <IconChat className="h-6 w-6" />}
      </button>
      {open && (
        <div ref={panelRef} onKeyDown={onPanelKeyDown} className="chat-panel fixed z-50 flex flex-col overflow-hidden rounded-md bg-white shadow-xl ring-1 ring-brand-300" role="dialog" aria-modal="true" aria-label="Asisten KMS Desa Digital">
          <div className="bg-brand-900 px-4 py-3 text-brand-50">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="font-bold">Asisten Desa Digital</p>
                <p className="text-xs text-brand-100">RAG leksikal · jawaban + sumber</p>
              </div>
              <div className="flex shrink-0 gap-1">
                <button
                  type="button"
                  onClick={() => setShowHelp((v) => !v)}
                  aria-expanded={showHelp}
                  aria-label="Cara kerja chatbot dan arti badge status"
                  title="Cara kerja & arti badge"
                  className="rounded-sm bg-white/10 px-2 py-1 text-[10px] font-semibold text-brand-50 transition hover:bg-white/20"
                >
                  Cara kerja
                </button>
                <button
                  type="button"
                  onClick={clear}
                  aria-label="Bersihkan percakapan"
                  title="Bersihkan percakapan"
                  className="rounded-sm bg-white/10 px-2 py-1 text-[10px] font-semibold text-brand-50 transition hover:bg-white/20"
                >
                  Bersihkan
                </button>
              </div>
            </div>
            <p
              className="mt-1.5 inline-flex items-center gap-1 rounded-sm bg-white/10 px-2 py-0.5 text-[10px] font-semibold text-brand-50"
              title={claimScopeNote({ role: role ?? "PUBLIC" })}
            >
              Sesi: {role ? roleLabel(role) : "memeriksa…"}
            </p>
          </div>

          <div ref={boxRef} className="min-h-0 flex-1 space-y-2 overflow-y-auto overscroll-contain p-3" aria-live="polite">
            {showHelp && (
              <div className="border-l-2 border-accent-500 bg-brand-100/60 p-3 text-[11px] leading-snug text-brand-800">
                <p className="font-bold">Cara kerja RAG</p>
                <ol className="mt-1 list-decimal space-y-0.5 pl-4">
                  <li>Pertanyaan + maksimal 6 pesan terakhir dikirim ke <code>/api/chat</code>.</li>
                  <li>Server membaca role dari sesi <code>auth()</code>, bukan dari body request.</li>
                  <li>Korpus berisi inovasi tayang, profil desa, inovator, pengajuan (sesuai scope role), dan dokumen pendukung.</li>
                  <li>Tokenisasi → skor TF-IDF → ambil top-3 dengan ambang 0,6.</li>
                  <li>Filter akses role dijalankan sebelum skor: klaim hanya untuk ADMIN, DESA pemilik, atau INOVATOR pemilik inovasi.</li>
                  <li>Tidak ada bukti ≥0,6 → abstain; ada bukti → jawaban template + sumber + tautan.</li>
                  <li>Pertanyaan hitung/ranking dijawab deterministik dari data, bukan LLM.</li>
                </ol>
                <p className="mt-2 font-bold">Arti badge status</p>
                <ul className="mt-1 space-y-0.5">
                  {STATUS_ORDER.map((s) => (
                    <li key={s}>
                      <span className="font-semibold">{STATUS_BADGE[s].label}:</span> {STATUS_BADGE[s].help}
                    </li>
                  ))}
                </ul>
                <p className="mt-2 text-brand-700">
                  Badge diambil dari respons <code>/api/chat</code> (mesin retrieval), bukan dari status data di MongoDB.
                  Status data (Tayang/Draf/Ditinjau) memakai badge terpisah di halaman katalog.
                </p>
              </div>
            )}

            {msgs.map((m, i) =>
              m.from === "user" ? (
                <p key={i} className="ml-auto max-w-[85%] whitespace-pre-line break-words rounded-md bg-brand-900 px-3 py-2 text-sm text-brand-50">
                  {m.text}
                </p>
              ) : (
                <div key={i} className="max-w-[95%] space-y-1.5">
                  <p className="whitespace-pre-line break-words rounded-md bg-brand-100 px-3 py-2 text-sm text-brand-800">{m.text}</p>

                  {m.status && (
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        title={STATUS_BADGE[m.status].help}
                        className={`inline-block rounded-sm px-2 py-0.5 text-[10px] font-semibold ${STATUS_BADGE[m.status].cls}`}
                      >
                        {STATUS_BADGE[m.status].label}
                      </span>
                      {m.retrieval && (
                        <span className="text-[10px] text-brand-500" title="Metadata retrieval dari respons API">
                          {retrievalLabel(m.retrieval)}
                        </span>
                      )}
                    </div>
                  )}
                  {m.scopeNote && <p className="text-[10px] leading-snug text-brand-500">{m.scopeNote}</p>}

                  {m.sources && m.sources.length > 0 && (
                    <div className="space-y-1">
                      {m.sources.map((s, si) => {
                        const body = (
                          <>
                            <span className="font-semibold text-brand-800">{s.title}</span>
                            <span className="ml-1 text-[10px] uppercase tracking-wide text-brand-600">
                              {COLLECTION_LABEL[s.collection] ?? s.collection}
                            </span>
                            <span className="mt-0.5 block line-clamp-2 text-[11px] leading-snug text-gray-600">{s.snippet}</span>
                          </>
                        );
                        if (!s.href) {
                          return <div key={si} className="border border-brand-100 bg-brand-50/60 p-2">{body}</div>;
                        }
                        // Link internal memakai next/link agar navigasi tidak
                        // me-reload halaman dan percakapan tetap terbuka.
                        return s.href.startsWith("/") ? (
                          <Link key={si} href={s.href} className="block border border-brand-200 bg-white p-2 transition hover:border-accent-500">
                            {body}
                          </Link>
                        ) : (
                          <a key={si} href={s.href} target="_blank" rel="noreferrer" className="block border border-brand-200 bg-white p-2 transition hover:border-accent-500">
                            {body}
                          </a>
                        );
                      })}
                    </div>
                  )}

                  {m.suggestions && m.suggestions.length > 0 && (
                    <div className="flex flex-wrap gap-1">
                      {m.suggestions.map((sg) => (
                        <button
                          key={sg}
                          type="button"
                          onClick={() => send(sg)}
                          disabled={loading}
                          className="rounded-sm border border-brand-200 bg-white px-2 py-0.5 text-[10px] font-medium text-brand-700 transition hover:border-accent-500 hover:text-accent-500 disabled:opacity-50"
                        >
                          {sg}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              ),
            )}
            {loading && <p className="text-sm text-brand-500">Mencari sumber…</p>}
          </div>

          <div className="chat-quick flex flex-wrap gap-1.5 border-t border-gray-100 p-2">
            {QUICK.map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => send(q)}
                disabled={loading}
                className="rounded-sm bg-brand-100 px-2.5 py-1 text-xs font-semibold text-brand-700 transition hover:bg-brand-200 disabled:opacity-50"
              >
                {q}
              </button>
            ))}
          </div>
          <form className="flex gap-2 p-2" onSubmit={(e) => { e.preventDefault(); send(input); }}>
            <input
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Tulis pertanyaan…"
              autoComplete="off"
              className="w-full rounded-md border border-brand-300 bg-white px-3 py-2 text-sm outline-none focus:border-brand-700 focus:ring-2 focus:ring-brand-200"
              aria-label="Pesan chatbot"
            />
            <button type="submit" className="shrink-0 rounded-md bg-brand-900 px-4 py-2 text-sm font-bold text-brand-50 transition hover:bg-brand-700 active:translate-y-px disabled:opacity-50" disabled={loading} aria-label="Kirim">
              <IconSend className="h-4 w-4" />
            </button>
          </form>
          <p className="border-t border-gray-100 px-3 py-2 text-[10px] leading-snug text-brand-500">{CHAT_DISCLAIMER}</p>
        </div>
      )}
    </>
  );
}
