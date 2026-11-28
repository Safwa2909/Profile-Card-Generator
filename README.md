# User Profile Card Generator

**Profile Studio** — A server-driven Node.js, Express, and SQLite web application for creating, customizing, persisting, and exporting dynamic HTML profile cards and deterministic SVG avatars.

> 🔗 **Live Demo:** https://profile-card-generator-55pk.onrender.com/

---

## Overview

User Profile Card Generator captures profile details from a clean studio form (`Name`, `Role`, `Bio`, `Skills`, `Social Links`, `Avatar Style`, `Accent Palette`, `Card Preset`, `Availability Status`, and optional `Avatar Image URL`), processes and sanitizes every input on the **Node.js** server, renders bespoke dynamic HTML profile cards paired with deterministic inline `<svg>` avatars, and stores records persistently in a **SQLite** database (`node:sqlite`).

---

## Key Features

- **Server-Side String Processing & Normalization** (`src/profileProcessor.js`)
  - Whitespace collapsing, smart Title Casing, monogram initials extraction, and URL-safe `@handle` slug generation.
  - Bio line-break normalization and word/character counting.
  - Comma/semicolon/newline skill parsing, case-insensitive deduplication, and casing normalization (e.g., `js` → `JavaScript`, `nodejs` → `Node.js`, `sqlite` → `SQLite`).
  - Social URL normalization and platform/handle extraction for **GitHub**, **LinkedIn**, **X/Twitter**, and **Portfolio/Website** links (rejecting non-`http(s)` schemes such as `javascript:`).
  - Strict HTML entity escaping across all rendered user strings to prevent XSS.

- **Interactive SVG Avatar Studio**
  - Deterministic server-side `<svg>` avatar generation hashed from the user's `@handle` and initials — zero external avatar images required.
  - **4 Avatar Styles:** `Monogram`, `Geometric`, `Pixel Grid`, and `Character`.
  - **6 Studio Accent Palettes:** `Amber` (`#D97706`), `Terracotta` (`#C2410C`), `Forest` (`#15803D`), `Slate` (`#334155`), `Crimson` (`#B91C1C`), and `Obsidian` (`#18181B`).
  - Supports optional external avatar image URL overrides with automatic Base64 SVG fallback on image load errors.

- **Card Style Presets & Availability Status Pills**
  - **3 Card Presets:** `Editorial Studio`, `Terminal Dev`, and `Compact Badge`.
  - **Optional Status Pills:** `None`, `Open to Work`, `Building`, and `Available for Hire`.

- **Bespoke Dual-Theme UI**
  - Default **Neutral Carbon & Warm Amber** dark studio theme (`#0B0B0C` canvas, `#141416` panels, `#D97706` / `#F59E0B` amber accents).
  - Toggleable **Light Editorial** mode (`#F6F4EF` warm alabaster canvas, `#FFFFFF` cards, `#C2410C` terracotta accents) persisted in `localStorage` (`profileStudioMode`) with pre-paint initialization.

- **Export & Download Options** (`public/app.js`)
  - **Copy HTML:** Copies the active server-rendered card HTML directly to the clipboard.
  - **Download PNG:** Renders the active profile card onto a 2x HTML5 `<canvas>` and exports `<handle>-card.png`.
  - **Download Avatar (.svg):** Exports the server-generated vector avatar as `<handle>-avatar.svg`.

- **Saved Profiles Gallery (Full CRUD)**
  - Persists records in `data/profiles.db` with automatic `PRAGMA table_info` schema migration for legacy databases.
  - Live search filter by name, `@handle`, role, skill, or availability status.
  - Non-destructive **Load Preview** (loads any saved card into the Card Output panel and scrolls to the top without overwriting form inputs).
  - Full inline **Edit** workflow (`PUT /profiles/:id`) with an editing indicator banner, **Cancel Edit**, **Clear Form**, standalone shareable card pages (`/profiles/:id`), and **Delete** support.

---

## Tech Stack & Project Structure

- **Runtime:** Node.js `>=22.5.0` (uses built-in `node:sqlite` `DatabaseSync` and `node:test`)
- **Server Framework:** Express `^5.1.0` (`express`)
- **Database:** SQLite (`data/profiles.db` via `node:sqlite`)
- **Frontend:** Server-rendered HTML5, Vanilla CSS (`public/styles.css`), Vanilla ES Modules/DOM JS + HTML5 Canvas (`public/app.js`)
- **Typography:** Space Grotesk (headings), Inter (UI & body), JetBrains Mono (`@handles`, badges, skill tags, terminal preset)

```text
profile_card_generator/
├── data/
│   └── profiles.db          # Auto-created SQLite database (gitignored)
├── public/
│   ├── app.js               # Client interactivity, PNG/SVG export, edit & gallery filter
│   └── styles.css           # Neutral Carbon & Light Editorial theme styles + card presets
├── src/
│   ├── app.js               # Express app factory and REST/HTML route handlers
│   ├── db.js                # SQLite schema, auto-migration, and CRUD repository
│   ├── profileProcessor.js  # String normalization, validation, and 4-style SVG studio
│   └── renderer.js          # Server-side HTML page and dynamic profile card renderer
├── test/
│   └── app.test.js          # Automated unit & HTTP integration tests (node:test)
├── .gitignore
├── package.json
├── README.md
└── server.js                # HTTP server entry point (binds process.env.PORT || 3000)
```

---

## RESTful API & Route Reference

| Method | Path | Request Payload | Response |
| --- | --- | --- | --- |
| `GET` | `/` | — | Server-rendered Studio HTML page (`200 text/html`) |
| `POST` | `/generate` | URL-encoded form fields | Saves profile to SQLite & returns server-rendered HTML (`201` / `400`) |
| `POST` | `/api/preview` | JSON profile fields | `{ success, profile, cardHtml }` without saving (`200` / `400`) |
| `GET` | `/profiles` | — | `{ success, profiles }` with `cardHtml`, `previewHtml`, and `avatarSvg` (`200`) |
| `GET` | `/profiles/:id` | — | Standalone shareable server-rendered card page (`200` / `404`) |
| `POST` | `/profiles` | JSON profile fields | Creates profile; returns `{ success, profile, cardHtml, avatarSvg }` (`201` / `400`) |
| `PUT` | `/profiles/:id` | JSON profile fields | Updates existing profile; returns `{ success, profile, cardHtml, avatarSvg }` (`200` / `400` / `404`) |
| `DELETE` | `/profiles/:id` | — | Deletes profile record; returns `{ success: true }` (`200` / `404`) |
| `GET` | `/api/profiles` | — | JSON alias of `GET /profiles` |
| `GET` | `/api/profiles/:id` | — | `{ success, profile, cardHtml }` single JSON record (`200` / `404`) |
| `POST` | `/api/profiles` | JSON profile fields | JSON alias of `POST /profiles` |
| `PUT` | `/api/profiles/:id` | JSON profile fields | JSON alias of `PUT /profiles/:id` |
| `DELETE` | `/api/profiles/:id` | — | JSON alias of `DELETE /profiles/:id` |
| `GET` | `/api/health` | — | `{ ok: true, database: "sqlite", totalProfiles }` (`200`) |

### Example JSON Profile Record

```json
{
  "id": 1,
  "name": "Ada Lovelace",
  "role": "Principal Systems Architect",
  "handle": "@ada-lovelace",
  "initials": "AL",
  "bio": "Designing resilient web tooling and clean developer interfaces.",
  "bioWordCount": 8,
  "skills": ["Node.js", "Express.js", "SQLite", "HTML", "CSS"],
  "socialLinks": [
    {
      "platform": "GitHub",
      "url": "https://github.com/ada-lovelace",
      "handle": "@ada-lovelace"
    },
    {
      "platform": "LinkedIn",
      "url": "https://linkedin.com/in/ada-lovelace",
      "handle": "/in/ada-lovelace"
    }
  ],
  "avatarUrl": null,
  "theme": "carbon",
  "avatarStyle": "geometric",
  "accentColor": "#D97706",
  "cardPreset": "editorial",
  "status": "Building",
  "createdAt": "2026-11-28 08:05:12",
  "avatarSvg": "<svg xmlns=\"http://www.w3.org/2000/svg\" ...>...</svg>"
}
```

---

## Local Setup

1. **Install dependencies:**
   ```bash
   npm install
   ```
2. **Start the server:**
   ```bash
   npm start
   ```
   The application runs at `http://localhost:3000`.
3. **Run the automated test suite:**
   ```bash
   npm test
   ```

---

## Deploying to Render

1. Push this repository to GitHub (`git push -u origin main`).
2. In **Render**, create a new **Web Service** connected to your GitHub repository:
   - **Environment:** `Node`
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
   - **Node Version:** `22.5.0` or higher (configured via `engines.node` in `package.json`; set `NODE_VERSION=22.14.0` or `24` if your Render environment defaults to an older Node release).
3. Render automatically injects `PORT`, which `server.js` binds via `process.env.PORT || 3000`.
4. Once deployed, replace `[Add Render Live URL Here]` at the top of this `README.md` with your live Render URL.
