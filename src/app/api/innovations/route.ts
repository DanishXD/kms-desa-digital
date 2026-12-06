import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { canListAllInnovations } from "@/lib/access";
import { publicError } from "@/lib/errors";
import { CROSS_ORIGIN_MESSAGE, isSameOrigin } from "@/lib/origin";
import { parsePositiveInt } from "@/lib/query";
import { innovationPatchSchema, innovationSchema, innovationStatusSchema } from "@/lib/validation";
import { createInnovation, getInnovation, listInnovations, updateInnovation } from "@/server/store";
import type { SessionUser } from "@/server/store";

export async function GET(req: Request) {
  // Draf dan filter status hanya untuk ADMIN; pengunjung selalu melihat katalog tayang.
  const session = await auth();
  const role = (session?.user as { role?: string } | undefined)?.role;
  const isAdmin = canListAllInnovations(role);
  const { searchParams } = new URL(req.url);
  const all = isAdmin && searchParams.get("all") === "1";
  // Nilai status asing diabaikan agar tidak menghasilkan daftar kosong bohong.
  const status = innovationStatusSchema.safeParse(searchParams.get("status"));
  const data = await listInnovations({
    q: searchParams.get("q") ?? undefined,
    category: searchParams.get("category") ?? undefined,
    status: isAdmin && status.success ? status.data : undefined,
    sort: searchParams.get("sort") ?? undefined,
    page: parsePositiveInt(searchParams.get("page"), 1, 10_000),
    perPage: parsePositiveInt(searchParams.get("perPage"), 9, 48),
    publishedOnly: !all,
  });
  return NextResponse.json(data);
}

export async function POST(req: Request) {
  if (!isSameOrigin(req.headers)) return NextResponse.json({ error: CROSS_ORIGIN_MESSAGE }, { status: 403 });
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Silakan masuk dulu." }, { status: 401 });
  try {
    const parsed = innovationSchema.safeParse(await req.json());
    if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message }, { status: 400 });
    const slug = await createInnovation(session.user as unknown as SessionUser, parsed.data);
    return NextResponse.json({ ok: true, slug });
  } catch (e) {
    const { message, status } = publicError(e);
    return NextResponse.json({ error: message }, { status });
  }
}

export async function PATCH(req: Request) {
  if (!isSameOrigin(req.headers)) return NextResponse.json({ error: CROSS_ORIGIN_MESSAGE }, { status: 403 });
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  try {
    const body = await req.json() as { id?: string };
    if (typeof body.id !== "string" || !body.id) return NextResponse.json({ error: "id wajib diisi." }, { status: 400 });
    const parsed = innovationPatchSchema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message }, { status: 400 });
    const { status, ...content } = parsed.data;
    const item = await getInnovation(body.id);
    if (!item) return NextResponse.json({ error: "Tidak ditemukan." }, { status: 404 });
    await updateInnovation(session.user as unknown as SessionUser, item.id, content, status);
    return NextResponse.json({ ok: true });
  } catch (e) {
    const { message, status } = publicError(e);
    return NextResponse.json({ error: message }, { status });
  }
}
