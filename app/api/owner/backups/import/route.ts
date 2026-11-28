import { NextResponse } from "next/server";
import { importBackupSchema } from "@/lib/validation";
import { restoreBackupPayload } from "@/lib/backup";
import { firstZodError, jsonError, requireOwner } from "@/lib/http";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const denied = await requireOwner();
  if (denied) return denied;
  const body = await req.json().catch(() => null);
  const parsed = importBackupSchema.safeParse(body);
  if (!parsed.success) return jsonError(firstZodError(parsed.error), 400);
  await restoreBackupPayload(parsed.data.payload);
  return NextResponse.json({ ok: true, menuCount: parsed.data.payload.menu.length, orderCount: parsed.data.payload.orders.length });
}
