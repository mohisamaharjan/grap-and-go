import { NextResponse } from "next/server";
import { desc } from "drizzle-orm";
import { db } from "@/lib/db";
import { backups } from "@/lib/schema";
import { buildBackupPayload } from "@/lib/backup";
import { requireOwner } from "@/lib/http";

export const dynamic = "force-dynamic";

export async function GET() {
  const denied = await requireOwner();
  if (denied) return denied;
  const rows = await db
    .select({ id: backups.id, menuCount: backups.menuCount, orderCount: backups.orderCount, createdAt: backups.createdAt })
    .from(backups)
    .orderBy(desc(backups.id));
  return NextResponse.json({
    backups: rows.map((b) => ({ id: b.id, menuCount: b.menuCount, orderCount: b.orderCount, createdAt: b.createdAt.toISOString() })),
  });
}

export async function POST() {
  const denied = await requireOwner();
  if (denied) return denied;
  const payload = await buildBackupPayload();
  const [row] = await db
    .insert(backups)
    .values({ payload, menuCount: payload.menu.length, orderCount: payload.orders.length })
    .returning({ id: backups.id, createdAt: backups.createdAt });
  return NextResponse.json(
    { id: row.id, menuCount: payload.menu.length, orderCount: payload.orders.length, createdAt: row.createdAt.toISOString() },
    { status: 201 }
  );
}
