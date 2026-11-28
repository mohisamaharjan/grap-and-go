import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { backups } from "@/lib/schema";
import { jsonError, requireOwner } from "@/lib/http";

export const dynamic = "force-dynamic";

export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const denied = await requireOwner();
  if (denied) return denied;
  const id = Number((await ctx.params).id);
  if (!Number.isInteger(id) || id <= 0) return jsonError("Bad backup id", 400);
  const rows = await db.select().from(backups).where(eq(backups.id, id)).limit(1);
  if (rows.length === 0) return jsonError("Backup not found", 404);
  const filename = `grab-go-backup-${rows[0].createdAt.toISOString().slice(0, 10)}-${rows[0].id}.json`;
  return new NextResponse(JSON.stringify(rows[0].payload, null, 2), {
    headers: {
      "Content-Type": "application/json",
      "Content-Disposition": `attachment; filename="${filename}"`,
    },
  });
}
