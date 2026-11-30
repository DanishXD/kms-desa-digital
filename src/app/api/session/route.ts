import { NextResponse } from "next/server";
import { auth } from "@/auth";

export const dynamic = "force-dynamic";

/** Sesi untuk UI. Role tetap dibaca dari server, bukan dari client. */
export async function GET() {
  const session = await auth().catch(() => null);
  const user = (session?.user ?? {}) as Record<string, unknown>;
  return NextResponse.json(
    {
      authenticated: !!session?.user,
      name: typeof user.name === "string" ? user.name : null,
      role: typeof user.role === "string" ? user.role : null,
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
