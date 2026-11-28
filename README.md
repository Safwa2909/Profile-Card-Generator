# User Profile Card Generator

A form-based **Node.js + Express + SQLite** web application where user inputs (`Name`, `Role`, `Bio`, `Skills`, `Social Links`, optional `Avatar URL`, and `Theme`) are processed on the server using string manipulation, rendered dynamically as HTML profile cards with auto-generated SVG avatars, and persisted in a SQLite database.

## Features

- **HTML Form Input**: Captures Name, Role/Headline, Bio, comma-separated Skills, structured Social Links (GitHub, LinkedIn, X/Twitter, Portfolio/Website), optional Avatar Image URL, and Card Theme.
- **Server-Side String Manipulation (`src/profileProcessor.js`)**:
  - Whitespace collapsing, smart Title Casing, initial extraction (`AL`), and URL-safe `@handle` slug generation.
  - Bio normalization with word & character counting.
  - Skill splitting, deduplication, and casing normalization (`js` -> `JavaScript`, `nodejs` -> `Node.js`, `sqlite` -> `SQLite`).
  - Social URL normalization & platform/handle extraction (accepts either handles like `@octocat` or full URLs, enforcing `http://` / `https://` only).
  - HTML escaping on all user inputs to prevent XSS.
- **Dynamic HTML & SVG Avatar Rendering (`src/renderer.js`)**:
  - Generates complete profile card HTML on the Node.js server.
  - Automatically generates a themed inline SVG initials avatar when no image URL is provided (and uses it as an automatic fallback if an external image fails to load).
  - Supports both classic form submission (`POST /generate`) and live AJAX preview/submission (`POST /api/preview`, `POST /api/profiles`).
- **SQLite Database Persistence (`src/db.js`)**:
  - Uses Node.js built-in `node:sqlite` (`DatabaseSync`) stored in `data/profiles.db`.
  - Shareable card pages at `/profiles/:id` plus full listing and deletion support.

## Requirements

- **Node.js `>= 22.5.0`** (tested on `v24.19.0`, uses built-in `node:sqlite`)

## Local Setup

```bash
npm install
npm start
```

Open `http://localhost:3000` in your browser.

Run the automated test suite:

```bash
npm test
```

## API & Routes

| Method | Path | Description |
| --- | --- | --- |
| `GET` | `/` | Renders the main form, live card preview, and saved SQLite gallery |
| `POST` | `/generate` | Server-side form POST handler; validates, saves to SQLite, and returns dynamic HTML |
| `GET` | `/profiles/:id` | Shareable standalone server-rendered profile card page |
| `POST` | `/api/preview` | Processes inputs and returns server-rendered `cardHtml` without saving |
| `POST` | `/api/profiles` | Processes inputs, saves to SQLite, and returns `{ profile, cardHtml }` |
| `GET` | `/api/profiles` | Lists all saved profiles with rendered `cardHtml` |
| `DELETE` | `/api/profiles/:id` | Deletes a profile record from SQLite |
| `GET` | `/api/health` | Health and database count check |

## Publishing to GitHub & Live Demo

1. Create a new repository on GitHub and push:
   ```bash
   git add .
   git commit -m "Build User Profile Card Generator with Node.js, Express, and SQLite"
   git remote add origin <your-github-repo-url>
   git push -u origin main
   ```
2. Deploy to a Node.js host for a Live Demo Link (e.g., **Render**, **Railway**, or **Fly.io**):
   - **Build Command**: `npm install`
   - **Start Command**: `npm start`
   - **Node Version**: `22.5+` or `24` (set via `engines.node` in `package.json`)
