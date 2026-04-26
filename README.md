# DSA Progress Tracker

A full-stack practice dashboard for tracking Data Structures and Algorithms preparation across a 330-problem bank, topic mastery, daily streaks, notes, favorites, time logs, and recommended study queues.

## Features

- JWT-style authentication with PBKDF2 password hashing.
- 330 generated practice problems across 10 core DSA categories.
- Problem filtering by topic, difficulty, status, favorites, company, and tag.
- Per-problem status, confidence, notes, attempts, stars, and time tracking.
- Dashboard analytics for completion, streaks, active days, topic coverage, difficulty mix, heatmaps, and badges.
- Daily study plan with adjustable goal and focus topics.
- Progress export/import as JSON.
- Local JSON persistence in `data/store.json`.

## Tech Stack

- React and Vite client
- Node.js and Express API
- File-backed persistence for local development
- CSS dashboard UI with responsive layouts

## Run Locally

```bash
npm install
npm run dev
```

The app runs at `http://127.0.0.1:5173`, with the API at `http://127.0.0.1:4170`.

## Production Build

```bash
npm run build
npm run server
```

After a build, the Express server can serve the compiled React app from `client/dist`.
