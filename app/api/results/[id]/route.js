import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { deleteResultById } from "@/lib/storage";
import { ADMIN_SESSION_COOKIE, ADMIN_SESSION_TOKEN } from "@/lib/auth";

function isAuthed() {
  const c = cookies().get(ADMIN_SESSION_COOKIE);
  return c?.value === ADMIN_SESSION_TOKEN;
}

function isSameOriginAjax(req) {
  // Simple CSRF mitigation — a browser form post can't set this header
  // without a preflight, so requiring it blocks basic cross-site form CSRF.
  return req.headers.get("x-requested-with") === "fetch";
}

export async function DELETE(req, { params }) {
  if (!isAuthed()) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!isSameOriginAjax(req)) {
    return NextResponse.json({ error: "Invalid request." }, { status: 403 });
  }
  const { id } = params;
  if (!id) return NextResponse.json({ error: "Missing id" }, { status: 400 });

  const ok = await deleteResultById(id);
  if (!ok) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ ok: true });
}
