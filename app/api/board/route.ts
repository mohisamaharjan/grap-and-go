import { NextResponse } from "next/server";
import { asc, inArray } from "drizzle-orm";
import { db } from "@/lib/db";
import { orders } from "@/lib/schema";

export const dynamic = "force-dynamic";

export async function GET() {
  const rows = await db
    .select({ code: orders.code, status: orders.status })
    .from(orders)
    .where(inArray(orders.status, ["preparing", "ready"]))
    .orderBy(asc(orders.seq));
  return NextResponse.json({
    preparing: rows.filter((r) => r.status === "preparing").map((r) => r.code),
    ready: rows.filter((r) => r.status === "ready").map((r) => r.code),
  });
}
