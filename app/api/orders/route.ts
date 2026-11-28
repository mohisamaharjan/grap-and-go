import { NextResponse } from "next/server";
import { inArray, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { menuItems, orderItems, orders } from "@/lib/schema";
import { placeOrderSchema } from "@/lib/validation";
import { firstZodError, jsonError } from "@/lib/http";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const parsed = placeOrderSchema.safeParse(body);
  if (!parsed.success) return jsonError(firstZodError(parsed.error), 400);
  const { customerName, phone, items } = parsed.data;

  const ids = [...new Set(items.map((i) => i.menuItemId))];
  const menuRows = await db.select().from(menuItems).where(inArray(menuItems.id, ids));
  const byId = new Map(menuRows.map((m) => [m.id, m]));
  for (const i of items) {
    const m = byId.get(i.menuItemId);
    if (!m) return jsonError("One of the items no longer exists", 400);
    if (m.soldOut) return jsonError(`${m.name} is sold out right now`, 400);
  }
  const totalRs = items.reduce((sum, i) => sum + byId.get(i.menuItemId)!.priceRs * i.qty, 0);

  const created = await db.transaction(async (tx) => {
    const maxRow = await tx.execute(sql`select coalesce(max(seq), 100) as m from orders`);
    const seq = Number((maxRow.rows[0] as any).m) + 1;
    const code = `G-${seq}`;
    const [order] = await tx
      .insert(orders)
      .values({ seq, code, customerName, phone, totalRs, status: "preparing" })
      .returning();
    await tx.insert(orderItems).values(
      items.map((i) => {
        const m = byId.get(i.menuItemId)!;
        return { orderId: order.id, menuItemId: m.id, name: m.name, priceRs: m.priceRs, qty: i.qty };
      })
    );
    return order;
  });

  return NextResponse.json(
    { code: created.code, totalRs: created.totalRs, status: created.status },
    { status: 201 }
  );
}
