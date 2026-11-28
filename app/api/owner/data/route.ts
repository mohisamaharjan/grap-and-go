import { NextResponse } from "next/server";
import { asc, desc, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { menuItems, orderItems, orders } from "@/lib/schema";
import { requireOwner } from "@/lib/http";

export const dynamic = "force-dynamic";

function isToday(d: Date): boolean {
  const n = new Date();
  return d.getFullYear() === n.getFullYear() && d.getMonth() === n.getMonth() && d.getDate() === n.getDate();
}

export async function GET() {
  const denied = await requireOwner();
  if (denied) return denied;
  const allOrders = await db.select().from(orders).orderBy(desc(orders.seq));
  const allItems = await db.select().from(orderItems).orderBy(asc(orderItems.id));
  const menu = await db.select().from(menuItems).orderBy(asc(menuItems.sortOrder), asc(menuItems.id));
  const todays = allOrders.filter((o) => isToday(o.createdAt));
  const todaySalesRs = todays.reduce((s, o) => s + o.totalRs, 0);
  return NextResponse.json({
    today: { orderCount: todays.length, salesRs: todaySalesRs },
    orders: allOrders.map((o) => ({
      id: o.id, code: o.code, customerName: o.customerName, phone: o.phone,
      totalRs: o.totalRs, status: o.status, createdAt: o.createdAt.toISOString(),
      items: allItems.filter((i) => i.orderId === o.id).map((i) => ({ name: i.name, priceRs: i.priceRs, qty: i.qty })),
    })),
    menu: menu.map((m) => ({
      id: m.id, slug: m.slug, name: m.name, description: m.description,
      heatNote: m.heatNote, priceRs: m.priceRs, soldOut: m.soldOut,
    })),
  });
}
