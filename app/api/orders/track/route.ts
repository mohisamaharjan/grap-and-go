import { NextResponse } from "next/server";
import { asc, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { orderItems, orders } from "@/lib/schema";
import { jsonError } from "@/lib/http";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const code = new URL(req.url).searchParams.get("code")?.trim().toUpperCase();
  if (!code) return jsonError("Enter your pickup code", 400);
  const rows = await db.select().from(orders).where(eq(orders.code, code)).limit(1);
  if (rows.length === 0) return jsonError("No order found with that code", 404);
  const o = rows[0];
  const items = await db.select().from(orderItems).where(eq(orderItems.orderId, o.id)).orderBy(asc(orderItems.id));
  return NextResponse.json({
    code: o.code, status: o.status, totalRs: o.totalRs, customerName: o.customerName,
    createdAt: o.createdAt.toISOString(),
    items: items.map((i) => ({ name: i.name, priceRs: i.priceRs, qty: i.qty })),
  });
}
