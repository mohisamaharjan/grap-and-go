import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { ownerAccount } from "@/lib/schema";
import { createSession } from "@/lib/auth";
import { loginSchema } from "@/lib/validation";
import { firstZodError, jsonError } from "@/lib/http";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) return jsonError(firstZodError(parsed.error), 400);
  const rows = await db.select().from(ownerAccount).where(eq(ownerAccount.id, 1)).limit(1);
  if (!rows[0]?.pinHash) return jsonError("No owner PIN is set yet", 409);
  const ok = await bcrypt.compare(parsed.data.pin, rows[0].pinHash);
  if (!ok) return jsonError("Wrong PIN", 401);
  await createSession();
  return NextResponse.json({ ok: true });
}
