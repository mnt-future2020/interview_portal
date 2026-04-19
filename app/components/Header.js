"use client";

import Link from "next/link";

export default function Header({ rightText, timer }) {
  return (
    <header className="header">
      <Link href="/" className="brand" aria-label="MnT home">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/logo.png" alt="MnT — Magizh NexGen Technologies" />
      </Link>
      <div className="header-meta">
        {timer ? (
          <div className={`timer ${timer.danger ? "danger" : ""}`}>
            <span className="timer-dot" />
            {timer.label}
          </div>
        ) : (
          <span className="header-tag">{rightText || "Interview Portal"}</span>
        )}
      </div>
    </header>
  );
}
