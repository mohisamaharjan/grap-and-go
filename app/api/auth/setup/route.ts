import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { ownerAccount } from "@/lib/schema";
import { createSession } from "@/lib/auth";
import { setupPinSchema } from "@/lib/validation";
import { firstZodError, jsonError } from "@/lib/http";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const parsed = setupPinSchema.safeParse(body);
  if (!parsed.success) return jsonError(firstZodError(parsed.error), 400);
  const rows = await db.select().from(ownerAccount).where(eq(ownerAccount.id, 1)).limit(1);
  if (rows.length > 0 && rows[0].pinHash) return jsonError("Owner PIN is already set. Sign in instead.", 409);
  const pinHash = await bcrypt.hash(parsed.data.pin, 10);
  if (rows.length === 0) {
    await db.insert(ownerAccount).values({ id: 1, pinHash });
  } else {
    await db.update(ownerAccount).set({ pinHash, updatedAt: new Date() }).where(eq(ownerAccount.id, 1));
  }
  await createSession();
  return NextResponse.json({ ok: true });
}
