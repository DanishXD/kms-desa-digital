import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { publicError } from "@/lib/errors";
import { CROSS_ORIGIN_MESSAGE, isSameOrigin } from "@/lib/origin";
import { claimActionSchema, claimSchema, claimStatusSchema } from "@/lib/validation";
import { cancelClaim, createClaim, listClaimsForUser, moderateClaim } from "@/server/store";
import type { SessionUser } from "@/server/store";

const toUser = (u: unknown) => u as unknown as SessionUser;

export async function GET(req: Request) {
  try {
    const session = await auth();
    if (!session?.user) return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
    const user = toUser(session.user);
    const { searchParams } = new URL(req.url);
    // Nilai status asing diabaikan, bukan diteruskan ke query.
    const status = claimStatusSchema.safeParse(searchParams.get("status"));
    const items = await listClaimsForUser(user, {
      villageId: searchParams.get("villageId") ?? undefined,
      status: status.success ? status.data : undefined,
    });
    return NextResponse.json({ items });
  } catch (e) {
    const { message, status } = publicError(e);
    return NextResponse.json({ error: message }, { status });
  }
}

export async function POST(req: Request) {
  if (!isSameOrigin(req.headers)) return NextResponse.json({ error: CROSS_ORIGIN_MESSAGE }, { status: 403 });
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Silakan masuk dulu." }, { status: 401 });
  try {
    const parsed = claimSchema.safeParse(await req.json());
    if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message }, { status: 400 });
    const id = await createClaim(toUser(session.user), parsed.data.innovationId, parsed.data.message);
    return NextResponse.json({ ok: true, id });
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
    const parsed = claimActionSchema.safeParse(await req.json());
    if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Aksi tidak valid." }, { status: 400 });
    const user = toUser(session.user);
    const { id, action, notes } = parsed.data;
    if (action === "CANCELLED") await cancelClaim(user, id);
    else await moderateClaim(user, id, action, notes);
    return NextResponse.json({ ok: true });
  } catch (e) {
    const { message, status } = publicError(e);
    return NextResponse.json({ error: message }, { status });
  }
}
