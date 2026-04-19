"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Header from "../components/Header";
import { QUESTIONS, TOTAL_QUESTIONS } from "@/lib/questions";

function formatTime(ms) {
  const total = Math.max(0, Math.floor(ms / 1000));
  const m = String(Math.floor(total / 60)).padStart(2, "0");
  const s = String(total % 60).padStart(2, "0");
  return `${m}:${s}`;
}

export default function TestPage() {
  const router = useRouter();
  const [candidate, setCandidate] = useState(null);
  const [startedAt, setStartedAt] = useState(null);
  const [durationMs, setDurationMs] = useState(30 * 60 * 1000);
  const [answers, setAnswers] = useState({});
  const [index, setIndex] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [err, setErr] = useState("");
  const [remaining, setRemaining] = useState(null);

  const submittedRef = useRef(false);
  const intervalRef = useRef(null);
  const answersRef = useRef(answers);
  useEffect(() => { answersRef.current = answers; }, [answers]);

  const clearTimer = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/test/session", { cache: "no-store" });
        const data = await res.json();
        if (cancelled) return;
        if (!data.active) {
          router.replace("/");
          return;
        }
        setCandidate(data.candidate);
        setStartedAt(data.startedAt);
        setDurationMs(data.durationMs);
        setRemaining(data.remainingMs);
      } catch {
        router.replace("/");
      }
    })();
    return () => { cancelled = true; };
  }, [router]);

  const submit = useCallback(async (auto = false, beacon = false) => {
    if (submittedRef.current) return;
    submittedRef.current = true;
    clearTimer();
    setSubmitting(true);
    setErr("");

    const payload = JSON.stringify({ answers: answersRef.current, autoSubmitted: auto });

    if (beacon && typeof navigator !== "undefined" && navigator.sendBeacon) {
      const ok = navigator.sendBeacon("/api/submit", new Blob([payload], { type: "application/json" }));
      if (ok) return;
    }

    try {
      const res = await fetch("/api/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-Requested-With": "fetch" },
        body: payload,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Submission failed");

      sessionStorage.setItem("lastResult", JSON.stringify(data));
      router.replace("/submit");
    } catch (e) {
      submittedRef.current = false;
      setSubmitting(false);
      setErr(e.message);
    }
  }, [router, clearTimer]);

  useEffect(() => {
    if (!startedAt) return;
    const endsAt = startedAt + durationMs;

    const tick = () => {
      const left = endsAt - Date.now();
      setRemaining(left);
      if (left <= 0) {
        clearTimer();
        if (!submittedRef.current) submit(true);
      }
    };

    tick();
    intervalRef.current = setInterval(tick, 1000);
    return clearTimer;
  }, [startedAt, durationMs, submit, clearTimer]);

  useEffect(() => {
    const onHide = () => {
      if (document.visibilityState === "hidden" && !submittedRef.current) {
        submit(true, true);
      }
    };
    document.addEventListener("visibilitychange", onHide);
    return () => document.removeEventListener("visibilitychange", onHide);
  }, [submit]);

  const timer = useMemo(() => {
    if (remaining == null) return null;
    return { label: formatTime(remaining), danger: remaining <= 60_000 };
  }, [remaining]);

  if (!candidate) return null;

  const safeIndex = Math.min(Math.max(index, 0), TOTAL_QUESTIONS - 1);
  const q = QUESTIONS[safeIndex];
  const progress = ((safeIndex + 1) / TOTAL_QUESTIONS) * 100;
  const selectedIdx = answers[q.id];

  const setAnswer = (optIdx) => setAnswers({ ...answers, [q.id]: optIdx });
  const goNext = () => { if (safeIndex < TOTAL_QUESTIONS - 1) setIndex(safeIndex + 1); };
  const goPrev = () => { if (safeIndex > 0) setIndex(safeIndex - 1); };

  const onManualSubmit = () => {
    const unanswered = QUESTIONS.filter((qq) => answers[qq.id] === undefined);
    if (unanswered.length) {
      setErr(`${unanswered.length} question(s) remaining. Please answer all before submitting.`);
      const firstUnansweredIdx = QUESTIONS.findIndex((qq) => answers[qq.id] === undefined);
      setIndex(firstUnansweredIdx);
      return;
    }
    submit(false);
  };

  return (
    <>
      <Header timer={timer} />
      <main className="page-container">
        <div className="page-header">
          <h1>Assessment in Progress</h1>
          <p>{candidate.name} · {Object.keys(answers).length} of {TOTAL_QUESTIONS} answered</p>
        </div>

        <div className="progress-bar">
          <div className="progress-fill" style={{ width: `${progress}%` }} />
        </div>

        <div className="card">
          <div className="q-header">
            <span className="q-badge">{q.category}</span>
            <span className="q-counter">Question {safeIndex + 1} / {TOTAL_QUESTIONS}</span>
          </div>

          <div className="q-text">{q.question}</div>

          <div className="options">
            {q.options.map((opt, i) => (
              <label key={i} className={`option ${selectedIdx === i ? "selected" : ""}`}>
                <input
                  type="radio"
                  name={`q-${q.id}`}
                  checked={selectedIdx === i}
                  onChange={() => setAnswer(i)}
                />
                <span><b>{String.fromCharCode(65 + i)}.</b> {opt}</span>
              </label>
            ))}
          </div>

          {err && <div className="alert alert-error">{err}</div>}

          <div className="nav-row">
            <button type="button" className="btn btn-outline" onClick={goPrev} disabled={safeIndex === 0}>
              Previous
            </button>
            {safeIndex < TOTAL_QUESTIONS - 1 ? (
              <button type="button" className="btn" onClick={goNext} disabled={selectedIdx === undefined}>
                Next
              </button>
            ) : (
              <button type="button" className="btn" onClick={onManualSubmit} disabled={submitting}>
                {submitting ? "Submitting…" : "Submit Test"}
              </button>
            )}
          </div>
        </div>

        <div className="card">
          <div className="small muted" style={{ marginBottom: 10 }}>Question navigator</div>
          <div className="q-nav">
            {QUESTIONS.map((qq, i) => {
              const answered = answers[qq.id] !== undefined;
              const current = i === safeIndex;
              const cls = `q-nav-btn ${current ? "current" : ""} ${answered ? "answered" : ""}`.trim();
              return (
                <button
                  key={qq.id}
                  type="button"
                  onClick={() => setIndex(i)}
                  className={cls}
                  title={qq.category}
                  aria-label={`Go to question ${i + 1}${answered ? " (answered)" : ""}`}
                >
                  {i + 1}
                </button>
              );
            })}
          </div>
        </div>
      </main>

      {submitting && (
        <div className="overlay" role="status" aria-live="polite">
          <div className="overlay-card">
            <div className="spinner" aria-hidden="true" />
            <div>Submitting your responses…</div>
          </div>
        </div>
      )}
    </>
  );
}
