import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { menuItems, orderItems } from "@/lib/schema";
import { menuPatchSchema } from "@/lib/validation";
import { firstZodError, jsonError, requireOwner } from "@/lib/http";

export const dynamic = "force-dynamic";

export async function PATCH(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const denied = await requireOwner();
  if (denied) return denied;
  const id = Number((await ctx.params).id);
  if (!Number.isInteger(id) || id <= 0) return jsonError("Bad menu item id", 400);
  const body = await req.json().catch(() => null);
  const parsed = menuPatchSchema.safeParse(body);
  if (!parsed.success) return jsonError(firstZodError(parsed.error), 400);
  const patch: Record<string, unknown> = { updatedAt: new Date() };
  if (parsed.data.name !== undefined) patch.name = parsed.data.name;
  if (parsed.data.priceRs !== undefined) patch.priceRs = parsed.data.priceRs;
  if (parsed.data.description !== undefined) patch.description = parsed.data.description;
  if (parsed.data.heatNote !== undefined) patch.heatNote = parsed.data.heatNote;
  if (parsed.data.soldOut !== undefined) patch.soldOut = parsed.data.soldOut;
  if (parsed.data.sortOrder !== undefined) patch.sortOrder = parsed.data.sortOrder;
  const rows = await db.update(menuItems).set(patch).where(eq(menuItems.id, id)).returning();
  if (rows.length === 0) return jsonError("Menu item not found", 404);
  return NextResponse.json({ ok: true });
}

export async function DELETE(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const denied = await requireOwner();
  if (denied) return denied;
  const id = Number((await ctx.params).id);
  if (!Number.isInteger(id) || id <= 0) return jsonError("Bad menu item id", 400);

  // Past orders keep their name/price snapshot; just detach their menu link.
  await db.update(orderItems).set({ menuItemId: null }).where(eq(orderItems.menuItemId, id));
  const rows = await db.delete(menuItems).where(eq(menuItems.id, id)).returning({ id: menuItems.id });
  if (rows.length === 0) return jsonError("Menu item not found", 404);
  return NextResponse.json({ ok: true });
}
