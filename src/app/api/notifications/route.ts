import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { publicError } from "@/lib/errors";
import { CROSS_ORIGIN_MESSAGE, isSameOrigin } from "@/lib/origin";
import { markNotificationsRead, userNotifications } from "@/server/store";
import type { SessionUser } from "@/server/store";

const toUser = (u: unknown) => u as unknown as SessionUser;

export async function GET() {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  try {
    const user = toUser(session.user);
    const items = await userNotifications(user.id);
    const unread = items.filter((n) => !n.read).length;
    return NextResponse.json({ items, unread });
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
    const user = toUser(session.user);
    await markNotificationsRead(user.id);
    return NextResponse.json({ ok: true });
  } catch (e) {
    const { message, status } = publicError(e);
    return NextResponse.json({ error: message }, { status });
  }
}
