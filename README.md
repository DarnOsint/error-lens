# 🔍 error-lens

> Self-hosted error monitoring — open-source Sentry alternative. Catch JS/Node errors via a lightweight SDK, store in SQLite, and view in a React dashboard with error grouping, stack traces, and occurrence history.

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![Node.js](https://img.shields.io/badge/node-%3E%3D16-brightgreen.svg)](https://nodejs.org)
[![React](https://img.shields.io/badge/React-18-blue.svg)](https://react.dev)

---

## ✨ Features

- **Lightweight SDK** — single JS file, works in browser and Node.js, auto-captures uncaught errors
- **Error grouping** — identical errors are grouped by type + message fingerprint
- **Occurrence tracking** — see first seen, last seen, and count per error group
- **Stack traces** — full stack traces stored per event
- **Event context** — URL, user agent, and custom context captured automatically
- **React dashboard** — dark-mode UI with stats, charts, issue list, and event detail
- **Resolve & delete** — manage issues directly from the dashboard
- **SQLite storage** — zero external database dependency
- **Self-hosted** — your data stays on your server

---

## 🚀 Getting Started

### 1. Start the server

```bash
git clone https://github.com/DarnOsint/error-lens.git
cd error-lens
npm install
npm start
```

Server runs at `http://localhost:3001`. A default project is created automatically — copy its DSN from the terminal.

### 2. Install the SDK

**Browser:**
```html
<script src="http://localhost:3001/sdk/error-lens-sdk.js"></script>
<script>
  ErrorLens.init({ dsn: 'http://localhost:3001/ingest/YOUR_PROJECT_ID' });
</script>
```

**Node.js:**
```js
const ErrorLens = require('./sdk/error-lens-sdk');
ErrorLens.init({ dsn: 'http://localhost:3001/ingest/YOUR_PROJECT_ID' });
```

### 3. Capture errors manually

```js
// Capture an exception
try {
  riskyOperation();
} catch (err) {
  ErrorLens.captureError(err, { userId: '123', feature: 'checkout' });
}

// Capture a message
ErrorLens.captureMessage('Payment processed', 'info', { amount: 49.99 });
```

### 4. Build the dashboard (optional, for production)

```bash
cd client && npm install && npm run build
```

The server will serve the built client at `http://localhost:3001`.

---

## 🏗️ Architecture

```
error-lens/
├── server/
│   ├── index.js     # Express server + REST API
│   └── db.js        # SQLite database (better-sqlite3)
├── client/          # React + Vite dashboard
│   └── src/
│       ├── App.jsx
│       └── components/
│           ├── Dashboard.jsx    # Stats + daily chart + SDK snippet
│           ├── ErrorGroups.jsx  # Issue list with resolve/delete
│           └── EventDetail.jsx  # Stack trace + event context
├── sdk/
│   └── error-lens-sdk.js   # Universal JS SDK
└── data/
    └── errors.db    # SQLite database (auto-created)
```

---

## 🔌 API Reference

| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/ingest/:projectId` | Ingest error event (called by SDK) |
| `GET` | `/api/projects` | List all projects |
| `POST` | `/api/projects` | Create project |
| `GET` | `/api/projects/:id/groups` | List error groups |
| `GET` | `/api/groups/:id/events` | Get events for a group |
| `POST` | `/api/groups/:id/resolve` | Mark group as resolved |
| `DELETE` | `/api/groups/:id` | Delete group + events |
| `GET` | `/api/projects/:id/stats` | Get project stats |

---

## 📝 License

MIT — see [LICENSE](LICENSE)

---

## 💖 Support This Project

If this tool helped you, please consider donating to support continued development:

- **Solana (SOL):** `DScse4Skd1JpW3sc7RrdMeJdZVkUpXw6X98B28Uv9Gmp`
- **Bitcoin (BTC):** `bc1pzwa89e05x3ym25729tdduc0t77ktpe2xf24mwlw6ryamx3dz6v9q478eul`

Every satoshi and lamport counts. Thank you! 🙏
