// Admin credentials & session constants
// Set these via .env.local — the fallback values here are only to keep
// development bootable.

export const ADMIN_EMAIL = (process.env.ADMIN_EMAIL || "admin@example.com").toLowerCase();
export const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "change-me";

export const ADMIN_SESSION_COOKIE = "mnt_admin_session";
export const ADMIN_SESSION_TOKEN = "mnt-admin-ok-2026";

// Test duration (minutes)
export const TEST_DURATION_MINUTES = 30;
export const TEST_DURATION_MS = TEST_DURATION_MINUTES * 60 * 1000;
// Small skew tolerance on the server so a candidate isn't rejected for a
// few hundred ms of clock drift.
export const TEST_GRACE_MS = 60 * 1000;
