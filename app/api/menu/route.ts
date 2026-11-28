import { NextResponse } from "next/server";
import { asc } from "drizzle-orm";
import { db } from "@/lib/db";
import { menuItems } from "@/lib/schema";

export const dynamic = "force-dynamic";

export async function GET() {
  const rows = await db.select().from(menuItems).orderBy(asc(menuItems.sortOrder), asc(menuItems.id));
  return NextResponse.json(
    {
      items: rows.map((m) => ({
        id: m.id, slug: m.slug, name: m.name, description: m.description,
        heatNote: m.heatNote, priceRs: m.priceRs, soldOut: m.soldOut,
      })),
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
