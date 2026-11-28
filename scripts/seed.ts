import { loadLocalEnv } from "../lib/env";
loadLocalEnv();
import { db, closeDb } from "../lib/db";
import { menuItems, ownerAccount } from "../lib/schema";
import { MENU_SEED } from "../lib/menu-data";
import { sql } from "drizzle-orm";

async function main() {
  // Idempotent: insert the 4 items only when their slug is missing; never touch orders or the PIN.
  for (const item of MENU_SEED) {
    await db
      .insert(menuItems)
      .values(item)
      .onConflictDoNothing({ target: menuItems.slug });
  }
  // Ensure the single owner row exists (PIN stays unset until the owner creates one).
  await db.insert(ownerAccount).values({ id: 1, pinHash: null }).onConflictDoNothing({ target: ownerAccount.id });

  const menuCount = await db.$count(menuItems);
  const orderCount = await db.execute(sql`select count(*)::int as c from orders`);
  const owner = await db.select().from(ownerAccount);
  console.log(`Seed done. menu_items=${menuCount} orders=${(orderCount.rows[0] as any).c} pinSet=${Boolean(owner[0]?.pinHash)}`);
  await closeDb();
}
main().catch(async (e) => {
  console.error(e);
  await closeDb().catch(() => {});
  process.exit(1);
});
