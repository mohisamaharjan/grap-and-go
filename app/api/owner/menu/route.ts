import { NextResponse } from "next/server";
import { asc, eq, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { menuItems } from "@/lib/schema";
import { menuCreateSchema } from "@/lib/validation";
import { firstZodError, jsonError, requireOwner } from "@/lib/http";

export const dynamic = "force-dynamic";

export async function GET() {
  const denied = await requireOwner();
  if (denied) return denied;
  const rows = await db.select().from(menuItems).orderBy(asc(menuItems.sortOrder), asc(menuItems.id));
  return NextResponse.json({
    items: rows.map((m) => ({
      id: m.id, slug: m.slug, name: m.name, description: m.description,
      heatNote: m.heatNote, priceRs: m.priceRs, soldOut: m.soldOut, sortOrder: m.sortOrder,
    })),
  });
}

function slugify(name: string): string {
  const base = name
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 70);
  return base || "item";
}

async function uniqueSlug(base: string): Promise<string> {
  let slug = base;
  for (let n = 2; n <= 200; n++) {
    const rows = await db
      .select({ id: menuItems.id })
      .from(menuItems)
      .where(eq(menuItems.slug, slug))
      .limit(1);
    if (rows.length === 0) return slug;
    slug = `${base}-${n}`;
  }
  return `${base}-${Date.now()}`;
}

export async function POST(req: Request) {
  const denied = await requireOwner();
  if (denied) return denied;
  const body = await req.json().catch(() => null);
  const parsed = menuCreateSchema.safeParse(body);
  if (!parsed.success) return jsonError(firstZodError(parsed.error), 400);
  const { name, description, heatNote, priceRs, soldOut } = parsed.data;

  const slug = await uniqueSlug(slugify(name));
  const maxRow = await db
    .select({ max: sql<number>`coalesce(max(${menuItems.sortOrder}), 0)` })
    .from(menuItems);

  const rows = await db
    .insert(menuItems)
    .values({ slug, name, description, heatNote, priceRs, soldOut, sortOrder: (maxRow[0]?.max ?? 0) + 1 })
    .returning();

  return NextResponse.json(
    {
      ok: true,
      item: {
        id: rows[0].id, slug: rows[0].slug, name: rows[0].name, description: rows[0].description,
        heatNote: rows[0].heatNote, priceRs: rows[0].priceRs, soldOut: rows[0].soldOut,
        sortOrder: rows[0].sortOrder,
      },
    },
    { status: 201 },
  );
}
