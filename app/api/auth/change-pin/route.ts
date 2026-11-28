import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { ownerAccount } from "@/lib/schema";
import { changePinSchema } from "@/lib/validation";
import { firstZodError, jsonError, requireOwner } from "@/lib/http";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const denied = await requireOwner();
  if (denied) return denied;
  const body = await req.json().catch(() => null);
  const parsed = changePinSchema.safeParse(body);
  if (!parsed.success) return jsonError(firstZodError(parsed.error), 400);
  const rows = await db.select().from(ownerAccount).where(eq(ownerAccount.id, 1)).limit(1);
  if (!rows[0]?.pinHash) return jsonError("No owner PIN is set yet", 409);
  const ok = await bcrypt.compare(parsed.data.currentPin, rows[0].pinHash);
  if (!ok) return jsonError("Current PIN is wrong", 401);
  const pinHash = await bcrypt.hash(parsed.data.newPin, 10);
  await db.update(ownerAccount).set({ pinHash, updatedAt: new Date() }).where(eq(ownerAccount.id, 1));
  return NextResponse.json({ ok: true });
}
