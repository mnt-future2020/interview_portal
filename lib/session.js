import crypto from "crypto";

const SECRET = process.env.MNT_SESSION_SECRET || "dev-insecure-secret-change-me";
export const TEST_SESSION_COOKIE = "mnt_test_session";

function b64url(buf) {
  return Buffer.from(buf).toString("base64url");
}

function unb64url(s) {
  return Buffer.from(String(s), "base64url");
}

export function signSession(payload) {
  const body = b64url(JSON.stringify(payload));
  const sig = crypto.createHmac("sha256", SECRET).update(body).digest("base64url");
  return `${body}.${sig}`;
}

export function verifySession(token) {
  if (!token || typeof token !== "string") return null;
  const idx = token.indexOf(".");
  if (idx <= 0) return null;
  const body = token.slice(0, idx);
  const sig = token.slice(idx + 1);
  const expected = crypto.createHmac("sha256", SECRET).update(body).digest("base64url");
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return null;
  if (!crypto.timingSafeEqual(a, b)) return null;
  try {
    return JSON.parse(unb64url(body).toString("utf8"));
  } catch {
    return null;
  }
}
