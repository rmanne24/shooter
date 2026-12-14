

# SHOOTER

### Every scene. Every call. Right on time.

A simple, cinematic call sheet builder for film productions. Organise shoot details, scenes, and cast in one place — then share a clean, time-ordered call sheet that everyone can follow.

**[Live Demo](YOUR_VERCEL_URL)** · **[GitHub Repository](YOUR_GITHUB_URL)**

---

## The idea

A call sheet is one of the most important documents on a film set. It tells the crew where to be, when to arrive, and what the day looks like.

SHOOTER makes creating one straightforward. Add the shoot details, organise scenes and cast, and get a clean, printable call sheet without wrestling with spreadsheets or complicated production software.

## Features

- **Shoot day details** — Set the production date, location, and general call time.
- **Scene management** — Add scenes with scene numbers, descriptions, and scheduled times.
- **Cast management** — Keep cast members, character names, and individual call times organised.
- **Live preview** — See the call sheet take shape as you edit.
- **Automatic time ordering** — Scenes and cast entries are organised by their scheduled times.
- **Shareable call sheets** — Generate a read-only link that can be opened independently.
- **Print-ready layout** — Export a clean A4 call sheet using the browser's print dialog.
- **Local persistence** — Your call sheets are saved in your browser, so you can return to them later.

## Screenshots

<img width="1910" height="1036" alt="Screenshot 2026-12-14 115746" src="https://github.com/user-attachments/assets/df9e94e8-61f8-4963-aff6-9bff4b08d1ac" />
<img width="1910" height="1036" alt="Screenshot 2026-12-14 115746" src="https://github.com/user-attachments/assets/c708bae9-7193-4725-9d99-12c3190e6e3d" />
<img width="1917" height="1087" alt="Screenshot 2026-12-14 120354" src="https://github.com/user-attachments/assets/fef2203e-5615-4323-96db-37f34ac8f5a2" />


## Tech Stack

| Technology | Purpose |
|---|---|
| React | UI |
| TypeScript | Type safety |
| Vite | Development and build tooling |
| Tailwind CSS | Styling |
| Lucide React | Icons |
| React Router | Client-side navigation |
| localStorage | Browser-based persistence |
| Vitest | Unit testing |

## Getting Started

### Prerequisites

- Node.js
- npm

### Installation

```bash
# Clone the repository
git clone YOUR_GITHUB_REPO_URL

# Move into the project directory
cd shooter

# Install dependencies
npm install

# Start the development server
npm run dev
```

Open the local URL printed in your terminal.

### Available scripts

```bash
npm run dev        # Start development server
npm run typecheck  # Run TypeScript checks
npm test           # Run tests
npm run build      # Create production build
```

## How it works

SHOOTER is intentionally lightweight:

1. Create a shoot sheet from the dashboard.
2. Enter the shoot date, location, and general call time.
3. Add scenes and their scheduled times.
4. Add cast members, characters, and individual call times.
5. Review the live call sheet preview.
6. Share a read-only link or print the sheet.

Call sheets are stored locally in the browser. Shared links contain a snapshot of the call sheet at the time the link is generated.

## Design decisions

- **No account required:** Keeps the experience quick to access.
- **Browser-based storage:** Avoids the need for a backend for this small use case.
- **Shareable snapshots:** Makes it possible to share a call sheet without requiring recipients to have an account.
- **Print-first thinking:** The layout is designed to remain useful as a real production document, not just as an app screen.

## Current limitations

- Call sheets are stored in the current browser and are not synced across devices.
- Shared links represent a snapshot; generate a new link after making changes.
- There is no team collaboration or authentication.

## Built with

Made as a product engineering take-home project for **Pauly Jr Pictures**.

