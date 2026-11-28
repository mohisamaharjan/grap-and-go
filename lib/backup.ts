import { asc } from "drizzle-orm";
import { db } from "./db";
import { menuItems, orderItems, orders } from "./schema";
import type { BackupPayload } from "./validation";

/** Build a full grab-go-backup v1 payload from the current database state. */
export async function buildBackupPayload(): Promise<BackupPayload> {
  const menu = await db.select().from(menuItems).orderBy(asc(menuItems.sortOrder), asc(menuItems.id));
  const allOrders = await db.select().from(orders).orderBy(asc(orders.seq));
  const allItems = await db.select().from(orderItems);
  const slugById = new Map(menu.map((m) => [m.id, m.slug]));
  return {
    format: "grab-go-backup",
    version: 1,
    exportedAt: new Date().toISOString(),
    menu: menu.map((m) => ({
      slug: m.slug,
      name: m.name,
      description: m.description,
      heatNote: m.heatNote,
      priceRs: m.priceRs,
      soldOut: m.soldOut,
      sortOrder: m.sortOrder,
    })),
    orders: allOrders.map((o) => ({
      seq: o.seq,
      code: o.code,
      customerName: o.customerName,
      phone: o.phone,
      totalRs: o.totalRs,
      status: (["preparing", "ready", "picked_up"].includes(o.status) ? o.status : "preparing") as
        | "preparing"
        | "ready"
        | "picked_up",
      createdAt: o.createdAt.toISOString(),
      items: allItems
        .filter((i) => i.orderId === o.id)
        .map((i) => ({
          name: i.name,
          priceRs: i.priceRs,
          qty: i.qty,
          menuSlug: i.menuItemId != null ? slugById.get(i.menuItemId) ?? null : null,
        })),
    })),
  };
}

/**
 * Replace menu + orders with the payload's contents, in one transaction.
 * Existing order ids change; seq/code/customer data are preserved exactly.
 */
export async function restoreBackupPayload(payload: BackupPayload): Promise<void> {
  await db.transaction(async (tx) => {
    await tx.delete(orderItems);
    await tx.delete(orders);
    await tx.delete(menuItems);

    const idBySlug = new Map<string, number>();
    for (const m of [...payload.menu].sort((a, b) => a.sortOrder - b.sortOrder)) {
      const [row] = await tx
        .insert(menuItems)
        .values({
          slug: m.slug,
          name: m.name,
          description: m.description,
          heatNote: m.heatNote,
          priceRs: m.priceRs,
          soldOut: m.soldOut,
          sortOrder: m.sortOrder,
        })
        .returning({ id: menuItems.id });
      idBySlug.set(m.slug, row.id);
    }

    for (const o of [...payload.orders].sort((a, b) => a.seq - b.seq)) {
      const [row] = await tx
        .insert(orders)
        .values({
          seq: o.seq,
          code: o.code,
          customerName: o.customerName,
          phone: o.phone,
          totalRs: o.totalRs,
          status: o.status,
          createdAt: new Date(o.createdAt),
          updatedAt: new Date(o.createdAt),
        })
        .returning({ id: orders.id });
      if (o.items.length > 0) {
        await tx.insert(orderItems).values(
          o.items.map((i) => ({
            orderId: row.id,
            menuItemId: i.menuSlug ? idBySlug.get(i.menuSlug) ?? null : null,
            name: i.name,
            priceRs: i.priceRs,
            qty: i.qty,
          }))
        );
      }
    }
  });
}
