# MythKeeper — Mythical Creature Sanctuary Manager

React end-term project. Users browse a bestiary of 110+ mythical creatures from Kazakh, Japanese, Slavic, Celtic, Greek, Norse and other mythologies, build enclosures in their own sanctuary, settle creatures with a compatibility check, and simulate sanctuary days: happy creatures bring visitors and income, unhappy ones may escape.

> Work in progress. The full design (data models, business rules, API, routes) is in [docs/SPEC.md](docs/SPEC.md).

## Tech stack

- React 19, React Router 7, Vite
- Redux Toolkit (global state) — stage 3+
- Vercel Serverless Functions — creatures API with server-side search, filters, sorting and pagination — stage 1
- Firebase Authentication + Cloud Firestore — accounts and sanctuary data — stage 3+
- PWA (vite-plugin-pwa / Workbox) — stage 9

## Getting started

Requirements: Node.js 22.12 or newer.

```bash
git clone https://github.com/ErasylKbtu/mythkeeper.git
cd mythkeeper
npm install
npm run dev
```

Open the address Vite prints (usually http://localhost:5173).

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Start the dev server |
| `npm run build` | Production build into `dist/` |
| `npm run preview` | Serve the production build locally |
| `npm run lint` | Run ESLint |
| `npm test` | Run unit tests (`tests/`) |

## Progress

- [x] Stage 0 — project setup, routing (nested routes, layouts, dynamic routes, 404), lazy loading, responsive layout, online/offline indicator
- [ ] Stage 1 — creatures dataset (110+) and `/api/creatures` API
- [ ] Stage 2 — catalog: search, filters, sorting, pagination, URL sync, details page
- [ ] Stage 3 — Firebase Auth, protected routes
- [ ] Stage 4 — domain logic (compatibility, comfort, day simulation) with tests
- [ ] Stage 5 — enclosures CRUD
- [ ] Stage 6 — settle creatures and simulate days
- [ ] Stage 7 — favorites and profile
- [ ] Stage 8 — dashboard
- [ ] Stage 9 — PWA and offline support
- [ ] Stage 10 — polish, images, final README
