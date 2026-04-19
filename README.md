# MnT Interview Portal

**Magizh NexGen Technologies (MnT)** — online aptitude + AI assessment for candidate screening.

Built with **Next.js 14 (App Router)** · No database needed · File-based storage (`data/results.json`).

---

## Features

- 30 MCQ questions — 20 Aptitude + 10 AI fundamentals (LLM, RAG, hallucination, prompt injection, vibe coding, etc.)
- Candidate form: Name, Email, Phone (all validated)
- One-question-at-a-time UI, jump-to-question navigator, progress bar
- Server-side auto scoring (answer key never exposed to the candidate)
- Admin dashboard with per-candidate score, aptitude/AI breakdown, search, CSV export, per-question review
- Watermark + MnT logo branding on every page
- Admin-only dashboard (cookie-auth + middleware-protected)

---

## Admin login

- Email: **kansha@mntfuture.com**
- Password: **pass**

(Change in `lib/auth.js` before production.)

---

## Run locally (Windows)

Requires Node.js 18.17+ (Node 20 LTS recommended).

Open **PowerShell** or **Command Prompt** inside this folder and run:

```
npm install
npm run dev
```

Then open:

- Candidate test → http://localhost:3000
- Admin login → http://localhost:3000/admin/login

To stop the server: `Ctrl + C`.

---

## Production build

```
npm run build
npm run start
```

Change port: `set PORT=8080 && npm run start` (cmd) or `$env:PORT=8080; npm run start` (PowerShell).

---

## Add your MnT logo

Save your MnT PNG logo as:

```
public\logo.png
```

(A placeholder will show until you add one.)

---

## Structure

```
mnt-interview/
├── app/
│   ├── page.js                  # Candidate registration
│   ├── test/page.js             # 30-question MCQ test
│   ├── submit/page.js           # Thank-you screen
│   ├── admin/
│   │   ├── login/page.js        # Admin login
│   │   └── dashboard/page.js    # Results dashboard
│   ├── api/
│   │   ├── submit/route.js
│   │   ├── results/route.js
│   │   └── login/route.js
│   ├── components/Header.js
│   ├── globals.css
│   └── layout.js
├── lib/
│   ├── questions.js             # Question bank + answer key
│   ├── storage.js               # JSON file I/O
│   └── auth.js                  # Admin credentials + session
├── middleware.js                # Protects /admin/dashboard
├── public/logo.png              # (add your MnT logo here)
├── data/results.json            # Submissions (auto-managed)
├── next.config.js
├── jsconfig.json
└── package.json
```

---

## Changing questions

Edit `lib/questions.js`. Each entry:

```js
{
  id: 1,
  category: "Aptitude",   // or "AI"
  question: "…",
  options: ["A", "B", "C", "D"],
  correctIndex: 1,        // 0..3
}
```

Restart `npm run dev` after edits.

---

Built for MnT interviews by **Kansha · CTO**.
