"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Header from "../components/Header";

export default function SubmitPage() {
  const router = useRouter();
  const [result, setResult] = useState(null);

  useEffect(() => {
    const raw = sessionStorage.getItem("lastResult");
    if (!raw) {
      router.replace("/");
      return;
    }
    setResult(JSON.parse(raw));
  }, [router]);

  if (!result) return null;

  return (
    <>
      <Header rightText="Submission Received" />
      <main className="page-container" style={{ maxWidth: 560 }}>
        <div className="card center">
          <div className="success-icon">✓</div>
          <h2 className="card-title">Thank you, {result.candidate?.name}</h2>
          <p className="card-subtitle" style={{ marginBottom: 18 }}>
            {result.autoSubmitted
              ? "Time ended — your answers were submitted automatically."
              : "Your responses have been recorded successfully."}
          </p>

          <div style={{ textAlign: "left", borderTop: "1px solid var(--mnt-border)", paddingTop: 16 }}>
            <div className="small muted">Submission ID</div>
            <div style={{ fontFamily: "monospace", fontWeight: 600, marginTop: 2 }}>{result.id}</div>
          </div>

          <div className={`alert ${result.emailSent ? "alert-info" : "alert-error"}`} style={{ marginTop: 18, textAlign: "left" }}>
            {result.emailSent
              ? `A copy of your score has been emailed to ${result.candidate?.email}.`
              : "We couldn't send the confirmation email right now, but your submission is saved."}
          </div>

          <div style={{ marginTop: 22 }}>
            <Link href="/" className="btn btn-outline">Back to Home</Link>
          </div>
        </div>

        <div className="footer-note">
          The hiring team will review your submission and reach out via email.
        </div>
      </main>
    </>
  );
}
