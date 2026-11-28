import { NextResponse } from "next/server";
import { isAuthed } from "./auth";

export function jsonError(message: string, status: number) {
  return NextResponse.json({ error: message }, { status });
}

export function firstZodError(error: { issues: { message: string }[] }): string {
  return error.issues[0]?.message ?? "Invalid input";
}

/** Returns a 401 response when the owner session is missing, otherwise null. */
export async function requireOwner(): Promise<NextResponse | null> {
  if (!(await isAuthed())) return jsonError("Owner sign-in required", 401);
  return null;
}
