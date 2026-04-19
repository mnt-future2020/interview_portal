import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { readResults } from "@/lib/storage";
import { ADMIN_SESSION_COOKIE, ADMIN_SESSION_TOKEN } from "@/lib/auth";

function isAuthed() {
  const c = cookies().get(ADMIN_SESSION_COOKIE);
  return c?.value === ADMIN_SESSION_TOKEN;
}

export async function GET() {
  if (!isAuthed()) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const results = await readResults();
    return NextResponse.json({ results });
  } catch (err) {
    console.error("results GET error", err);
    return NextResponse.json({ error: "Could not load results." }, { status: 500 });
  }
}
