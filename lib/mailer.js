import nodemailer from "nodemailer";

const SMTP_USER = process.env.SMTP_USER;
const SMTP_PASS = process.env.SMTP_PASS;
const FROM_NAME = "MnT Interview Portal";

let cachedTransporter = null;

function getTransporter() {
  if (!SMTP_USER || !SMTP_PASS) {
    throw new Error("SMTP credentials are not configured (SMTP_USER / SMTP_PASS).");
  }
  if (cachedTransporter) return cachedTransporter;
  cachedTransporter = nodemailer.createTransport({
    service: "gmail",
    auth: { user: SMTP_USER, pass: SMTP_PASS },
  });
  return cachedTransporter;
}

function escapeHtml(s) {
  return String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function buildScoreEmail(record) {
  const { candidate, score, total, percentage, aptitudeScore, aptitudeTotal, aiScore, aiTotal, id, submittedAt } = record;
  const submitted = new Date(submittedAt).toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  });
  const band =
    percentage >= 70 ? { label: "Excellent", color: "#15803d", bg: "#ecfdf5" } :
    percentage >= 40 ? { label: "Average",   color: "#b45309", bg: "#fffbeb" } :
                       { label: "Needs Work",color: "#b91c1c", bg: "#fef2f2" };

  const text = [
    `Hello ${candidate.name},`,
    ``,
    `Thank you for completing the MnT (Magizh NexGen Technologies) assessment.`,
    `Below is your result summary:`,
    ``,
    `Submission ID : ${id}`,
    `Submitted     : ${submitted}`,
    `Overall Score : ${score} / ${total}  (${percentage}%)`,
    `Aptitude      : ${aptitudeScore} / ${aptitudeTotal}`,
    `AI Section    : ${aiScore} / ${aiTotal}`,
    ``,
    `Our hiring team will review your submission and get back to you.`,
    ``,
    `— Magizh NexGen Technologies`,
  ].join("\n");

  const html = `
  <div style="font-family:-apple-system,Segoe UI,Roboto,sans-serif;background:#f6f8fb;padding:24px;color:#0f172a;">
    <div style="max-width:560px;margin:0 auto;background:#fff;border:1px solid #e2e8f0;border-radius:12px;overflow:hidden;">
      <div style="padding:20px 24px;border-bottom:1px solid #e2e8f0;">
        <div style="font-size:18px;font-weight:700;color:#1e6fd9;">MnT Interview Portal</div>
        <div style="font-size:12.5px;color:#64748b;margin-top:2px;">Magizh NexGen Technologies</div>
      </div>
      <div style="padding:24px;">
        <div style="font-size:15px;margin-bottom:16px;">Hello <b>${escapeHtml(candidate.name)}</b>,</div>
        <div style="font-size:14px;color:#334155;line-height:1.55;margin-bottom:20px;">
          Thank you for completing the MnT assessment. Below is your result summary.
        </div>
        <div style="display:inline-block;padding:6px 12px;border-radius:999px;background:${band.bg};color:${band.color};font-weight:700;font-size:12.5px;letter-spacing:0.3px;margin-bottom:16px;">
          ${band.label} · ${percentage}%
        </div>
        <table style="width:100%;border-collapse:collapse;font-size:14px;margin-bottom:18px;">
          <tbody>
            <tr><td style="padding:8px 0;color:#64748b;">Submission ID</td><td style="padding:8px 0;font-family:monospace;font-weight:600;text-align:right;">${escapeHtml(id)}</td></tr>
            <tr><td style="padding:8px 0;color:#64748b;border-top:1px solid #f1f5f9;">Submitted</td><td style="padding:8px 0;text-align:right;border-top:1px solid #f1f5f9;">${escapeHtml(submitted)}</td></tr>
            <tr><td style="padding:8px 0;color:#64748b;border-top:1px solid #f1f5f9;">Overall Score</td><td style="padding:8px 0;text-align:right;border-top:1px solid #f1f5f9;font-weight:700;">${score} / ${total} (${percentage}%)</td></tr>
            <tr><td style="padding:8px 0;color:#64748b;border-top:1px solid #f1f5f9;">Aptitude</td><td style="padding:8px 0;text-align:right;border-top:1px solid #f1f5f9;">${aptitudeScore} / ${aptitudeTotal}</td></tr>
            <tr><td style="padding:8px 0;color:#64748b;border-top:1px solid #f1f5f9;">AI Section</td><td style="padding:8px 0;text-align:right;border-top:1px solid #f1f5f9;">${aiScore} / ${aiTotal}</td></tr>
          </tbody>
        </table>
        <div style="font-size:13.5px;color:#475569;line-height:1.55;">
          Our hiring team will review your submission and get back to you. Please do not reply to this automated email.
        </div>
      </div>
      <div style="padding:14px 24px;background:#f8fafc;border-top:1px solid #e2e8f0;font-size:11.5px;color:#64748b;text-align:center;">
        © ${new Date().getFullYear()} Magizh NexGen Technologies — Confidential
      </div>
    </div>
  </div>`;

  return { text, html };
}

const RETRY_DELAYS_MS = [400, 1500];

async function sendWithRetry(mailOpts) {
  const t = getTransporter();
  let lastErr;
  for (let attempt = 0; attempt <= RETRY_DELAYS_MS.length; attempt += 1) {
    try {
      return await t.sendMail(mailOpts);
    } catch (err) {
      lastErr = err;
      const delay = RETRY_DELAYS_MS[attempt];
      if (delay == null) break;
      await new Promise((r) => setTimeout(r, delay));
    }
  }
  throw lastErr;
}

export async function sendScoreEmail(record) {
  const to = record?.candidate?.email;
  if (!to) throw new Error("Missing candidate email");

  const { text, html } = buildScoreEmail(record);

  return sendWithRetry({
    from: `"${FROM_NAME}" <${SMTP_USER}>`,
    to,
    subject: `Your MnT Assessment Result — ${record.percentage}%`,
    text,
    html,
  });
}
