import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { backups } from "@/lib/schema";
import { backupPayloadSchema, restoreBackupSchema } from "@/lib/validation";
import { restoreBackupPayload } from "@/lib/backup";
import { firstZodError, jsonError, requireOwner } from "@/lib/http";

export const dynamic = "force-dynamic";

export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const denied = await requireOwner();
  if (denied) return denied;
  const id = Number((await ctx.params).id);
  if (!Number.isInteger(id) || id <= 0) return jsonError("Bad backup id", 400);
  const body = await req.json().catch(() => null);
  const parsed = restoreBackupSchema.safeParse(body);
  if (!parsed.success) return jsonError("Restore needs confirm: true", 400);
  const rows = await db.select().from(backups).where(eq(backups.id, id)).limit(1);
  if (rows.length === 0) return jsonError("Backup not found", 404);
  const payloadParsed = backupPayloadSchema.safeParse(rows[0].payload);
  if (!payloadParsed.success) return jsonError("Saved backup is damaged and cannot be restored", 500);
  void firstZodError;
  await restoreBackupPayload(payloadParsed.data);
  return NextResponse.json({ ok: true, menuCount: payloadParsed.data.menu.length, orderCount: payloadParsed.data.orders.length });
}
