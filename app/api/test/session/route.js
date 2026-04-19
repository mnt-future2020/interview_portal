import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { verifySession, TEST_SESSION_COOKIE } from "@/lib/session";
import { TEST_DURATION_MS } from "@/lib/auth";

export async function GET() {
  const token = cookies().get(TEST_SESSION_COOKIE)?.value;
  const data = verifySession(token);
  if (!data?.email || !data?.startedAt) {
    return NextResponse.json({ active: false }, { status: 200 });
  }
  const remaining = data.startedAt + TEST_DURATION_MS - Date.now();
  if (remaining <= 0) {
    return NextResponse.json({ active: false, expired: true }, { status: 200 });
  }
  return NextResponse.json({
    active: true,
    candidate: { name: data.name, email: data.email, phone: data.phone },
    startedAt: data.startedAt,
    durationMs: TEST_DURATION_MS,
    remainingMs: remaining,
  });
}
