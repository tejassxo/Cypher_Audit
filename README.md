<div align="center">
  <img src="public/cypher-emblem.png" alt="Cypher Check Logo" width="120" />

  <h1>Cypher Check</h1>
  <p><strong>Private, 100% browser-only password strength checker, real breach-range inspector, and upgrade generator.</strong></p>

  <p>
    <img src="https://img.shields.io/badge/React-19-111111?style=flat-square&logo=react&logoColor=white" alt="React 19" />
    <img src="https://img.shields.io/badge/TypeScript-5.7-111111?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript" />
    <img src="https://img.shields.io/badge/Vite-6-111111?style=flat-square&logo=vite&logoColor=white" alt="Vite" />
    <img src="https://img.shields.io/badge/Tailwind_CSS-3-111111?style=flat-square&logo=tailwindcss&logoColor=white" alt="Tailwind CSS" />
    <img src="https://img.shields.io/badge/Privacy-100%25_Client--Side-16a34a?style=flat-square" alt="100% Client-Side" />
    <img src="https://img.shields.io/badge/License-MIT-333333?style=flat-square" alt="MIT License" />
  </p>

  <p>
    <a href="#features">Features</a> •
    <a href="#how-privacy-works">Privacy Model</a> •
    <a href="#keyboard-shortcuts">Shortcuts</a> •
    <a href="#getting-started">Getting Started</a> •
    <a href="#deploy-to-vercel">Deploy</a>
  </p>
</div>

---

## Overview

**Cypher Check** helps anyone check whether their password is safe **without ever sending it to a server**. Every calculation—entropy scoring, dictionary & leetspeak reversal, keyboard-pattern detection, personal-info profiling, CSPRNG password generation, and breach matching—runs strictly inside your browser using a dedicated **Web Worker** and the **Web Crypto API**.

No backend. No database. No cookies. No analytics.

---

## Features

- **Real-Time Password Audit (Web Worker)**: Non-blocking client-side analysis with instant color-coded feedback (**Red** = weak/exposed, **Amber** = average/warning, **Green** = strong/safe).
- **Pattern & Profiling Detection**:
  - Common passwords, English word roots, and proper names.
  - Leetspeak normalization (`@`/`4` → `a`, `3` → `e`, `1`/`!` → `i`, `0` → `o`, `$`/`5` → `s`, `7` → `t`) and reversed-word checks.
  - Ascending/descending sequential runs (including wrap-around like `67890`).
  - 2D QWERTY keyboard walk detection (Euclidean distance `≤ 1.5`).
  - Optional **Personal Info Checker** (first name, birth year, city/nickname) to flag targeted-profiling leaks.
- **Real k-Anonymity Breach Check (HIBP)**: Checks your password against Have I Been Pwned's public breach corpus by sending **only the first 5 characters** of a local SHA-1 hash (`Add-Padding: true`, `no-referrer`, `credentials: 'omit'`). Includes an **Offline Mode** toggle that cuts off all network requests.
- **Live "Proof of Privacy" Inspector**: Expandable drawer on the leak-check bar showing the exact outgoing URL (`GET https://api.pwnedpasswords.com/range/{prefix}`) and confirming `0 bytes` of your actual password left the browser.
- **Hardware-Aware Crack-Time Matrix**: Compares estimated resistance across `MD5 / SHA-1`, `SHA-256 / NTLM`, `bcrypt (cost=10)`, and `Argon2id`.
- **Inline Weakness Highlighter**: When revealing a password, highlights exact weak segments (`1998`, `qwerty`, dictionary roots, letter swaps) right below the input with hover explanations.
- **Built-in CSPRNG Generator**: One-click generation using `crypto.getRandomValues()` with a toggle between **4-Word Passphrases** and **Random Characters (12–32)**.
- **3 Stronger Upgrades + Typing Practice Drill**: Generates deterministic upgrades (`Break Up the Word`, `4-Word Passphrase`, `Site-Specific Pattern`) with Copy, Test, and a 3-round **"Can I Remember This?"** memory drill (1 visible, 2 hidden).
- **Single-Screen Checker + Get Started Landing Page**: Opens with a 2-second flying-cap logo intro (skippable & replayable, respects `prefers-reduced-motion`), flows into a plain-English **About & 7 Safety Tips** page, and transitions to a clean, no-scroll checker.
- **Dark / Light Theme with Radial Drop Transition**: Smooth GPU-accelerated `View Transitions API` ripple expanding from the toggle button, persisted in `localStorage`.
- **60-Second Auto-Clear Timer**: Automatically wipes the password from memory after inactivity on shared screens.
- **Installable PWA**: Includes `manifest.json` and a lightweight service worker (`sw.js`) for offline shell caching (never caches external API responses).

---

## How Privacy Works

```mermaid
flowchart LR
    A["User Password<br/>(Browser Memory)"] --> B["Dedicated Web Worker<br/>Local Pattern & Entropy Audit"]
    A --> C["Web Crypto API<br/>Local SHA-1 Hash"]
    C --> D["First 5 Hex Chars Only<br/>(e.g. 18A89)"]
    C --> E["Remaining 35 Chars<br/>(Never Sent)"]
    D -->|"GET /range/18A89<br/>Add-Padding: true"| F["HIBP Range API"]
    F -->|"Padded Suffix List"| G["Local Match Check<br/>(Inside Browser)"]
    E --> G
```

### Security Hardening
- Strict **Content Security Policy (CSP)** restricting `connect-src` to `'self'` and `https://api.pwnedpasswords.com`.
- `referrerPolicy: 'no-referrer'`, `cache: 'no-store'`, and `credentials: 'omit'` on HIBP range lookups.
- Security response headers configured in [`vercel.json`](vercel.json) (`X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: no-referrer`, `Permissions-Policy`).
- Service worker explicitly skips caching any external origin or non-`GET` request.

---

## Keyboard Shortcuts

| Shortcut | Action |
| --- | --- |
| `/` | Focus password input |
| `Esc` | Clear password field (while focused) |
| `Ctrl + Enter` | Show / hide password |
| `T` | Toggle Dark / Light theme |

---

## Tech Stack

- **UI & Build**: React 19, TypeScript 5.7, Vite 6, Tailwind CSS 3
- **Motion**: GSAP (`gsap` + `ScrollTrigger`) + native View Transitions API
- **Icons**: Lucide React + monochrome vector brand icons
- **Crypto & Concurrency**: Web Crypto API (`crypto.subtle.digest`, `crypto.getRandomValues`) + Web Worker
- **Testing**: Vitest

---

## Project Structure

```text
├── public/
│   ├── cypher-emblem.png              # Cropped shield emblem & favicon
│   ├── cypher-emblem-transparent.png  # Transparent hat layer for intro animation
│   ├── manifest.json                  # PWA manifest
│   └── sw.js                          # Offline app-shell service worker
├── src/
│   ├── components/
│   │   ├── IntroSplash.tsx            # 2-second flying-cap logo intro
│   │   ├── TopHudBar.tsx              # Header bar, nav, theme & offline toggles
│   │   ├── LandingPage.tsx            # Hero & "Get Started" entry view
│   │   ├── HygieneAndResearch.tsx     # 7 plain-English safety tips bento grid
│   │   ├── PasswordWorkstation.tsx    # Input, generator, highlighter, leak check, matrix
│   │   ├── SmartHardener.tsx          # 3 upgrade cards with Copy / Practice / Test
│   │   ├── MemoryDrillModal.tsx       # 3-round typing practice modal
│   │   └── SiteFooter.tsx             # Footer with in-app Privacy/Security/Terms/License modals
│   ├── types/audit.ts                 # Shared TypeScript contracts
│   ├── utils/passwordGenerator.ts     # CSPRNG passphrase & random password generator
│   └── workers/
│       ├── audit.worker.ts            # Local entropy, pattern, hardener & HIBP worker
│       └── __tests__/audit.worker.test.ts
├── index.html                         # CSP meta tag, fonts, PWA manifest
├── vercel.json                        # Security headers & SPA rewrites
└── LICENSE                            # MIT License
```

---

## Getting Started

```bash
# Install dependencies
npm install

# Start local dev server (http://localhost:5173)
npm run dev

# Run typecheck, unit tests, and production build
npx tsc -p tsconfig.app.json --noEmit
npm test
npm run build
```

---

## Deploy to Vercel

Import this repository in [Vercel](https://vercel.com) or deploy directly from the CLI:

```bash
npx vercel --prod
```

[`vercel.json`](vercel.json) is pre-configured with strict security headers and SPA fallback routing.

---

## License

Released under the [MIT License](LICENSE).

---

<div align="center">
  Built by <strong>Tejas Yadav</strong><br />
  <a href="https://github.com/tejassxo">GitHub</a> •
  <a href="https://mtejasyadav.vercel.app">Portfolio</a> •
  <a href="https://www.linkedin.com/in/tejassxo/">LinkedIn</a>
</div>
