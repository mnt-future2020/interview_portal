import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { findResultById, updateResultFields } from "@/lib/storage";
import { ADMIN_SESSION_COOKIE, ADMIN_SESSION_TOKEN } from "@/lib/auth";
import { sendScoreEmail } from "@/lib/mailer";

function isAuthed() {
  const c = cookies().get(ADMIN_SESSION_COOKIE);
  return c?.value === ADMIN_SESSION_TOKEN;
}

function isSameOriginAjax(req) {
  return req.headers.get("x-requested-with") === "fetch";
}

export async function POST(req, { params }) {
  if (!isAuthed()) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!isSameOriginAjax(req)) {
    return NextResponse.json({ error: "Invalid request." }, { status: 403 });
  }
  const { id } = params;
  const record = await findResultById(id);
  if (!record) return NextResponse.json({ error: "Not found" }, { status: 404 });

  try {
    await sendScoreEmail(record);
    await updateResultFields(id, { emailSent: true, emailError: null });
    return NextResponse.json({ ok: true });
  } catch (err) {
    const msg = err?.message || "Failed to send email";
    await updateResultFields(id, { emailError: msg });
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
