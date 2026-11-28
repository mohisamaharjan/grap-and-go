import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { ownerAccount } from "@/lib/schema";
import { isAuthed } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET() {
  const rows = await db.select().from(ownerAccount).where(eq(ownerAccount.id, 1)).limit(1);
  const pinSet = Boolean(rows[0]?.pinHash);
  return NextResponse.json({ pinSet, authed: pinSet ? await isAuthed() : false });
}
