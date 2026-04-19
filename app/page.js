"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Header from "./components/Header";
import { TEST_DURATION_MINUTES } from "@/lib/auth";

export default function HomePage() {
  const router = useRouter();
  const [form, setForm] = useState({ name: "", email: "", phone: "" });
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(false);

  const onChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const onStart = async (e) => {
    e.preventDefault();
    setErr("");

    if (!form.name.trim()) return setErr("Please enter your full name.");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email))
      return setErr("Please enter a valid email address.");
    if (!/^\+?[0-9\-\s]{7,15}$/.test(form.phone))
      return setErr("Please enter a valid phone number.");

    setLoading(true);
    try {
      const res = await fetch("/api/test/start", {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-Requested-With": "fetch" },
        body: JSON.stringify(form),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Could not start the test.");
      router.push("/test");
    } catch (e) {
      setErr(e.message);
      setLoading(false);
    }
  };

  return (
    <>
      <Header rightText="Candidate Registration" />
      <main className="page-container" style={{ maxWidth: 560 }}>
        <div className="page-header">
          <h1>Candidate Registration</h1>
          <p>Enter your details to begin the assessment.</p>
        </div>

        <div className="card">
          <h2 className="card-title">Your Details</h2>
          <p className="card-subtitle">All fields are required.</p>

          <form onSubmit={onStart}>
            <div className="form-row">
              <label htmlFor="name">Full Name</label>
              <input id="name" name="name" type="text" value={form.name} onChange={onChange} autoComplete="off" />
            </div>
            <div className="form-row">
              <label htmlFor="email">Email Address</label>
              <input id="email" name="email" type="email" value={form.email} onChange={onChange} autoComplete="off" />
            </div>
            <div className="form-row">
              <label htmlFor="phone">Phone Number</label>
              <input id="phone" name="phone" type="tel" value={form.phone} onChange={onChange} autoComplete="off" />
            </div>

            {err && <div className="alert alert-error">{err}</div>}

            <div className="alert alert-info" style={{ marginTop: 16 }}>
              30 questions · {TEST_DURATION_MINUTES} minutes · the test auto-submits when time ends.
            </div>

            <div className="nav-row">
              <span className="small muted">Your score will be emailed to you.</span>
              <button className="btn" type="submit" disabled={loading}>
                {loading ? "Starting…" : "Start Test"}
              </button>
            </div>
          </form>
        </div>

        <div className="footer-note">
          © {new Date().getFullYear()} Magizh NexGen Technologies. All rights reserved.
        </div>
      </main>
    </>
  );
}
