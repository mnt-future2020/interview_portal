import { NextResponse } from "next/server";
import { signSession, TEST_SESSION_COOKIE } from "@/lib/session";
import { hasSubmissionForEmail } from "@/lib/storage";
import { TEST_DURATION_MS } from "@/lib/auth";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^\+?[0-9\-\s]{7,15}$/;

export async function POST(req) {
  try {
    const body = await req.json().catch(() => null);
    const name = body?.name?.trim();
    const email = body?.email?.trim().toLowerCase();
    const phone = body?.phone?.trim();

    if (!name) return NextResponse.json({ error: "Name is required." }, { status: 400 });
    if (!email || !EMAIL_RE.test(email))
      return NextResponse.json({ error: "A valid email is required." }, { status: 400 });
    if (!phone || !PHONE_RE.test(phone))
      return NextResponse.json({ error: "A valid phone number is required." }, { status: 400 });

    if (await hasSubmissionForEmail(email)) {
      return NextResponse.json(
        { error: "A submission already exists for this email. Please contact the hiring team." },
        { status: 409 }
      );
    }

    const startedAt = Date.now();
    const token = signSession({ name, email, phone, startedAt });

    const res = NextResponse.json({ ok: true, startedAt, durationMs: TEST_DURATION_MS });
    res.cookies.set(TEST_SESSION_COOKIE, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: Math.ceil(TEST_DURATION_MS / 1000) + 120,
    });
    return res;
  } catch {
    return NextResponse.json({ error: "Server error." }, { status: 500 });
  }
}
