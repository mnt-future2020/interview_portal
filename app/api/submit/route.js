import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { QUESTIONS, TOTAL_QUESTIONS } from "@/lib/questions";
import { appendResult, hasSubmissionForEmail, updateResultFields } from "@/lib/storage";
import { sendScoreEmail } from "@/lib/mailer";
import { verifySession, TEST_SESSION_COOKIE } from "@/lib/session";
import { TEST_DURATION_MS, TEST_GRACE_MS } from "@/lib/auth";

export async function POST(req) {
  try {
    const body = await req.json().catch(() => null);
    const answers = body?.answers;
    const autoSubmitted = !!body?.autoSubmitted;

    if (!answers || typeof answers !== "object") {
      return NextResponse.json({ error: "Missing answers." }, { status: 400 });
    }

    const token = cookies().get(TEST_SESSION_COOKIE)?.value;
    const session = verifySession(token);
    if (!session?.email || !session?.startedAt) {
      return NextResponse.json(
        { error: "Test session is missing or invalid. Please restart the test." },
        { status: 401 }
      );
    }

    const now = Date.now();
    if (session.startedAt > now + TEST_GRACE_MS) {
      return NextResponse.json({ error: "Invalid session timestamp." }, { status: 400 });
    }
    const elapsed = now - session.startedAt;
    if (elapsed > TEST_DURATION_MS + TEST_GRACE_MS) {
      // Still accept and record, but mark it as late; the client's timer may
      // have missed its auto-submit.
      // We only hard-reject if it's grossly outside the window.
      if (elapsed > TEST_DURATION_MS + 5 * 60 * 1000) {
        return NextResponse.json({ error: "Test window has expired." }, { status: 410 });
      }
    }

    if (await hasSubmissionForEmail(session.email)) {
      const res = NextResponse.json(
        { error: "A submission already exists for this email." },
        { status: 409 }
      );
      res.cookies.set(TEST_SESSION_COOKIE, "", { path: "/", maxAge: 0 });
      return res;
    }

    let score = 0;
    let aptitudeScore = 0;
    let aiScore = 0;
    const breakdown = QUESTIONS.map((q) => {
      const chosen = answers[q.id];
      const correct = chosen === q.correctIndex;
      if (correct) {
        score += 1;
        if (q.category === "Aptitude") aptitudeScore += 1;
        else if (q.category === "AI") aiScore += 1;
      }
      return {
        id: q.id,
        category: q.category,
        question: q.question,
        selected: chosen ?? null,
        correctIndex: q.correctIndex,
        correct,
      };
    });

    const record = {
      id: `MNT-${Date.now()}-${Math.random().toString(36).slice(2, 7).toUpperCase()}`,
      submittedAt: new Date().toISOString(),
      autoSubmitted,
      candidate: {
        name: session.name,
        email: session.email,
        phone: session.phone,
        startedAt: new Date(session.startedAt).toISOString(),
      },
      score,
      total: TOTAL_QUESTIONS,
      aptitudeScore,
      aptitudeTotal: QUESTIONS.filter((q) => q.category === "Aptitude").length,
      aiScore,
      aiTotal: QUESTIONS.filter((q) => q.category === "AI").length,
      percentage: Math.round((score / TOTAL_QUESTIONS) * 100),
      breakdown,
      emailSent: false,
      emailError: null,
    };

    await appendResult(record);

    let emailSent = false;
    let emailError = null;
    try {
      await sendScoreEmail(record);
      emailSent = true;
    } catch (err) {
      emailError = err?.message || String(err);
      console.error("mailer error", err);
    }
    await updateResultFields(record.id, { emailSent, emailError });

    const res = NextResponse.json({ ...record, emailSent, emailError }, { status: 201 });
    res.cookies.set(TEST_SESSION_COOKIE, "", { path: "/", maxAge: 0 });
    return res;
  } catch (err) {
    console.error("submit error", err);
    return NextResponse.json({ error: "Server error while saving submission." }, { status: 500 });
  }
}
