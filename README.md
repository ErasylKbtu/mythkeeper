# MythKeeper — Mythical Creature Sanctuary Manager

React end-term project. Users browse a bestiary of 111 mythical creatures from 12 mythologies (Kazakh, Turkic, Japanese, Slavic, Greek, Celtic, Norse, Chinese and more), build enclosures in their own sanctuary, settle creatures after a compatibility check, and live sanctuary days: happy creatures bring visitors and income, unhappy ones may escape.

- **Live app:** https://mythkeeper.vercel.app
- **Repository:** https://github.com/ErasylKbtu/mythkeeper
- **Design notes** (data models, rules, formulas, routes): [docs/SPEC.md](docs/SPEC.md)

## Features

| Area | What is implemented |
|---|---|
| Bestiary | 111 creatures; server-side search, 8 filters (mythology, type, habitat, diet, size, rarity, activity, danger range), sorting by 5 fields, pagination with 6/12/24/48 per page; all state in the URL (`useSearchParams`) — survives reload and back/forward |
| Creature page | Separate request, 15+ fields, enclosure requirements, favorite toggle, settle panel |
| Enclosures (full CRUD) | Create, view, edit, delete in Firestore; validation (area/security can't drop below residents' needs, unique names); deleting releases residents in the same batch |
| **Business operation: settle** | Live compatibility report for every enclosure: biome, security, space, predator vs herbivore, coins, one copy of each legendary; predicted comfort with its reasons; re-checked inside a Firestore transaction |
| **Business operation: live a day** | Seeded simulation: happiness moves towards comfort, random moods, hunger when coins run out, escapes, visitor income, costs and fines; day report and journal; one transaction, can't run twice |
| Residents | Rename, move to another enclosure (with compatibility check), release |
| Auth | Firebase email/password; signup validation (email, 8+ chars with a digit and a special character, confirmation); persistent session; protected and guest-only routes with return to the original page |
| Personalization | Favorites with notes — guests in localStorage, users in Firestore, merged on sign-in; profile with stats, day journal and resident history |
| Dashboard | 6 statistics, balance-by-day chart (tooltips, table view, colour-blind-safe palette), breakdowns by mythology → catalog, enclosure fill → enclosure, happiness → filters the residents table |
| PWA | Installable; app shell precached; API NetworkFirst, images CacheFirst; the whole bestiary is saved in the browser after the first visit, so search, filters and every creature page work offline; offline page; online/offline badge; auto-retry on reconnect; update prompt that clears old caches |

## Tech stack

- React 19, React Router 7 (nested routes, layouts, dynamic routes, 10 lazy-loaded pages), Vite 7
- Redux Toolkit — auth, sanctuary, favorites, notifications
- Vercel Serverless Functions — the creatures API
- Firebase Authentication + Cloud Firestore (offline persistence, security rules)
- vite-plugin-pwa (Workbox)
- ESLint, `node:test` unit tests (79)

## Getting started

Requirements: Node.js 22.12 or newer.

```bash
git clone https://github.com/ErasylKbtu/mythkeeper.git
cd mythkeeper
npm install
cp .env.example .env.local   # then fill in the Firebase values (see below)
npm run dev
```

Open the address Vite prints (usually http://localhost:5173). The dev server also serves the API under `/api`, so no Vercel CLI is needed. Without Firebase keys the bestiary works and sign-in shows a clear message.

### Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Dev server with the API |
| `npm run build` | Production build into `dist/` (includes the Service Worker) |
| `npm run preview` | Serves the production build, also with the API — use it to test the PWA |
| `npm run lint` | ESLint |
| `npm test` | Unit tests: API queries, sanctuary rules, dashboard numbers, auth validation, Redux slices, favorites |

## Firebase setup

1. Create a project in the [Firebase console](https://console.firebase.google.com).
2. **Authentication → Sign-in method → Email/Password → Enable.**
3. **Databases & Storage → Firestore → Create database** (production mode).
4. **Firestore → Rules:** paste [firestore.rules](firestore.rules) and **Publish**.
5. **Project settings → Your apps → Web app**, then fill `.env.local` from `firebaseConfig`.

### Environment variables

| Name | Where to find it |
|---|---|
| `VITE_FIREBASE_API_KEY` | `firebaseConfig.apiKey` |
| `VITE_FIREBASE_AUTH_DOMAIN` | `firebaseConfig.authDomain` |
| `VITE_FIREBASE_PROJECT_ID` | `firebaseConfig.projectId` |
| `VITE_FIREBASE_STORAGE_BUCKET` | `firebaseConfig.storageBucket` |
| `VITE_FIREBASE_MESSAGING_SENDER_ID` | `firebaseConfig.messagingSenderId` |
| `VITE_FIREBASE_APP_ID` | `firebaseConfig.appId` (looks like `1:123…:web:abc…`) |

### Security

Protected routes only hide pages in the UI. The data is protected by [firestore.rules](firestore.rules): every user can read and write only `users/{their uid}` and its subcollections; every document is checked for allowed fields and value ranges; a new sanctuary must start with 1000 coins on day 1, coins can't go negative, the day only moves forward by one, and journal entries can't be changed.

## Deployment (Vercel)

1. On [vercel.com](https://vercel.com) → **Add New → Project** → import this repository. Vercel detects Vite; keep the defaults (`npm run build`, output `dist`).
2. **Settings → Environment Variables:** add the six `VITE_FIREBASE_*` variables, then redeploy.
3. Firebase console → **Authentication → Settings → Authorized domains:** add the `*.vercel.app` domain.

`api/*.js` become serverless functions automatically; [vercel.json](vercel.json) sends every other path to `index.html` so deep links like `/creatures/3` work.

## API

All endpoints are read-only (`GET`). Errors come back as `{ "error": "message" }`. Implementation: [api/](api/), query logic in [api/_lib/creaturesQuery.js](api/_lib/creaturesQuery.js).

### `GET /api/creatures`

| Parameter | Example | Notes |
|---|---|---|
| `q` | `дракон` | Search in name, original name and description. Case-insensitive, «ё» = «е», up to 100 characters |
| `mythology` | `kazakh,japanese` | kazakh, turkic, japanese, chinese, slavic, celtic, greek, norse, arabian, mesoamerican, african, hindu |
| `type` | `dragon` | beast, bird, dragon, spirit, humanoid, aquatic, insectoid |
| `habitat` | `steppe` | steppe, mountains, forest, swamp, lake, sea, desert, tundra, caves, ruins |
| `diet` | `carnivore` | carnivore, herbivore, omnivore, ethereal |
| `size` | `small,medium` | tiny, small, medium, large, huge |
| `rarity` | `legendary` | common, uncommon, rare, legendary |
| `activity` | `nocturnal` | diurnal, nocturnal, crepuscular |
| `dangerMin`, `dangerMax` | `3`, `5` | 1–5 |
| `sort` | `danger` | name (default), danger, rarity, size, feedCost |
| `order` | `desc` | asc (default), desc |
| `page` | `2` | Starts at 1 |
| `limit` | `24` | 6, 12 (default), 24, 48 |
| `_delay` | `1500` | Demo only: delays the response (up to 3000 ms) to show loading states and stale-response protection |

Several comma-separated values are OR-ed inside a filter; different filters are AND-ed.

```json
{
  "data": [{ "id": 3, "slug": "zheztyrnak", "name": "Жезтырнак", "nameOriginal": "Жезтырнақ",
             "mythology": "kazakh", "type": "humanoid", "habitats": ["steppe", "ruins"],
             "diet": "carnivore", "size": "medium", "danger": 5, "rarity": "rare", "image": null }],
  "meta": { "page": 1, "limit": 12, "total": 4, "totalPages": 1, "sort": "name", "order": "asc" }
}
```

Responses: `200`, `400` for an invalid parameter, `405` for other methods.

### `GET /api/creatures/:id`

The full record (22 fields). `404` if there is no such creature, `400` if the id is not a positive whole number.

### `GET /api/meta`

How many creatures have each filter value, e.g. `counts.mythology.kazakh = 11` (used for filter labels).

### `GET /api/export`

The whole bestiary in one response (`{ version, count, data }`, ~60 kB), used only to keep an offline copy in the browser. `?version=<current>` returns `{ version, upToDate: true }` when the copy is current, so the regular check is tiny.

## Data models

| Model | Where | Key fields |
|---|---|---|
| Creature | API, [shared/creatureSchema.js](shared/creatureSchema.js) | name, nameOriginal, mythology, type, habitats, diet, temperament, size, danger, rarity, activity, social, tempMin/tempMax, spaceNeed, feedCost, description |
| Profile | `users/{uid}` | displayName, email, coins, day, stats (settled / escaped / released) |
| Enclosure | `users/{uid}/enclosures/{id}` | name, biome, area, temperature, security, notes, residentCount, occupiedSpace |
| Resident | `users/{uid}/residents/{id}` | creatureId, creature snapshot, enclosureId, nickname, happiness, status (active / escaped / released), settledDay, leftDay |
| Journal entry | `users/{uid}/journal/{day}` | income, expenses, penalties, coins before/after, fed, avgHappiness, changes, events |
| Favorite | `users/{uid}/favorites/{creatureId}` (guests: localStorage) | name, mythology, rarity, note |

JSDoc typedefs are next to the services in [src/services/](src/services/).

## Architecture

```
api/                    Vercel functions + data (creatures.js) + query logic
shared/                 creature schema and labels, used by both api/ and src/
src/
  app/                  router, Redux store, listeners (auth, sanctuary, favorites)
  domain/               pure business rules: comfort, compatibility, day simulation,
                        enclosure validation, dashboard numbers, seeded random
  services/             everything that talks to the outside: API client, Firebase,
                        Firestore collections, localStorage (guestStorage.js only)
  features/             Redux slices: auth, sanctuary, favorites, notifications
  hooks/                useDebounce, useFetch, useCreatureQuery, useCreatures, useAuth,
                        useForm, useSanctuary, useCompatibility, useFavorites,
                        useOnlineStatus, useInstallPrompt
  components/           UI only: ui/, layout/, creatures/, enclosures/, residents/,
                        sanctuary/, favorites/, dashboard/
  layouts/              RootLayout, AuthLayout, SanctuaryLayout
  routes/               ProtectedRoute, GuestOnlyRoute
  pages/                one file per page
  styles/
tests/                  node:test unit tests
```

Rules of the codebase:

- **Components render and handle input.** Requests, caching, persistence and business rules live in services, hooks and `domain/`. ESLint blocks `localStorage` in UI code.
- **The URL is the catalog state**; global state (Redux) holds only shared data — the user, their sanctuary, favorites, notifications. Forms and menus use local state.
- **Live data:** signing in opens Firestore subscriptions (profile, enclosures, residents, journal, favorites); thunks only send changes and the subscriptions update the state.
- **Requests:** `useFetch` aborts outdated requests and ignores late responses; the catalog never refetches an unchanged query (normalized query string + cache).

### Routes

| Path | Page | Access |
|---|---|---|
| `/` | Home | everyone |
| `/about` | About | everyone |
| `/creatures`, `/creatures/:id` | Bestiary, creature | everyone |
| `/favorites` | Favorites | everyone |
| `/login`, `/signup` | Login, sign-up | guests only |
| `/dashboard` | Dashboard | signed in |
| `/enclosures`, `/enclosures/new`, `/enclosures/:id`, `/enclosures/:id/edit` | Enclosure management | signed in |
| `/profile` | Profile | signed in |
| `/offline` | Offline page | everyone |
| `*` | 404 | everyone |

## PWA and offline mode

The Service Worker runs only in a production build. Locally:

```bash
npm run build
npm run preview
```

In Chrome: open the site once, then DevTools → Network → **Offline** and reload. The whole bestiary keeps working — search, filters, sorting, pages and every creature — with a notice that it is the saved copy; it switches back to the server by itself when the connection returns.

**Offline bestiary.** After the first visit the app downloads `GET /api/export` into Cache Storage (`services/offlineBestiary.js`) and re-checks it every few hours. While online every search still goes to the server API; only when a request fails for lack of connection does `creaturesService` answer from the copy, running the same query code as the server (`api/_lib/creaturesQuery.js`).

| What | Strategy |
|---|---|
| App shell (HTML, JS, CSS, icons, all lazy pages) | Precache; any page URL falls back to the cached `index.html` |
| `/api/*` | NetworkFirst, cache `mythkeeper-api`, 7 days, 3 s network timeout |
| Whole bestiary | Copy in Cache Storage (`mythkeeper-bestiary`), refreshed by version; used only when the network fails |
| Images | CacheFirst, cache `mythkeeper-images`, 30 days |
| Sanctuary data | Firestore persistent local cache |
| New deploy | «Доступна новая версия» → «Обновить» activates the new Service Worker and deletes outdated files |

## Defense demo

1. Bestiary: search «дракон», filters «Японская + Легендарный», sort by danger; reload and use back — the state stays. Add `&_delay=2000` to the API to show loading and stale-response protection.
2. Favorite a creature as a guest → sign up → «Избранное из браузера перенесено в аккаунт».
3. Build «Ночная степь» (steppe, 400 m², 20 °C, security 5) → settle Жезтырнак → try Тулпар in the same enclosure (predator vs herbivore).
4. «Прожить день» a few times → day report, dashboard, profile journal.
5. Install the app → go offline → the whole bestiary still searches and filters (with the «saved copy» notice), enclosures still open → back online.
6. Deploy a change → «Доступна новая версия» → «Обновить».
