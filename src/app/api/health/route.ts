import { NextResponse } from "next/server";
import { logError } from "@/lib/errors";
import { prisma } from "@/server/store";

/** Health check publik: cukup status hidup, tanpa membocorkan mode/driver DB. */
export async function GET() {
  const p = await prisma().catch(() => null);
  if (!p) return NextResponse.json({ ok: true });
  try {
    await p.$runCommandRaw({ ping: 1 });
    return NextResponse.json({ ok: true });
  } catch (e) {
    logError("health", e);
    return NextResponse.json({ ok: false }, { status: 503 });
  }
}
