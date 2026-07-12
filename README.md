# Notes App

A full-stack notes app: search, tag, sort, and edit notes with Markdown content,
autosave, and optimistic UI updates.

## Live demo

- **Frontend:** https://notes-app-psi-lime.vercel.app/
- **Backend API:** https://notes-app-y6zn.onrender.com

> ⚠️ The backend is deployed on Render's free tier, which does two things
> worth knowing before testing: (1) it spins down when idle, so the first
> request after inactivity can take 30–60s to wake up; (2) it uses an
> ephemeral filesystem, so the JSON data file resets on every redeploy —
> notes created during testing won't persist indefinitely. See "Known
> issues" below for more detail.

## Tech stack & why

| Layer | Choice | Why |
|---|---|---|
| Backend framework | Express + TypeScript | Brief allows Express/Fastify/Nest; Express is the simplest fit for six small REST endpoints — no need for Nest's DI/module ceremony here. |
| Backend storage | [lowdb](https://github.com/typicode/lowdb) (JSON file) | Brief explicitly allows "in-file JSON... keep it simple." The store is isolated in one module (`src/store/db.ts`) behind a plain-function API, so swapping to MongoDB/Postgres later means rewriting that one file, not the app. |
| Validation | [Zod](https://zod.dev) | Gives field-level, human-readable error messages (the brief asks for "clear, actionable" errors) with almost no boilerplate, and the inferred TS types keep validation and typing in sync automatically. |
| Frontend framework | React + TypeScript (Vite) | Preferred stack per brief. Vite over CRA for fast dev server / HMR. |
| Server state | [TanStack Query](https://tanstack.com/query) | Notes are server-owned data — Query gives caching, refetching, loading/error states, and (critically) the mutation lifecycle hooks (`onMutate`/`onError`/`onSettled`) needed for optimistic updates with rollback, essentially for free. |
| UI state | [Zustand](https://github.com/pmndrs/zustand) | Search text, active tag, sort, selection — none of this is server data. Keeping it in a separate, tiny store (instead of e.g. Redux) avoids the common anti-pattern of duplicating server data into global state and manually re-syncing it. |
| Styling | Tailwind CSS v4 | Fast to build a distinctive, responsive design without hand-rolling a CSS architecture. |
| Content format | **Markdown** | Simpler to implement well (a textarea + a renderer) than a robust WYSIWYG rich-text editor, and Markdown source is trivially portable/exportable later. Rendered via `react-markdown`. |

## Architecture overview

```
backend/
  src/
    routes/         → Express routers (HTTP verb → controller)
    controllers/     → HTTP ⇄ domain translation, no business logic
    services/        → business logic: search/filter/sort/pagination, CRUD
    store/           → the only file that touches lowdb
    validation/       → Zod schemas (shared by create + update)
    middleware/       → centralized error handler (consistent error shape)
    __tests__/        → supertest integration tests against the real app

frontend/
  src/
    api/             → typed fetch wrapper + one function per endpoint
    hooks/            → useNotesQueries (React Query + optimistic updates),
                         useDebouncedValue, useOnlineStatus, useKeyboardShortcuts
    store/            → Zustand store for UI-only state
    components/        → presentational components
    App.tsx            → composition root
```

The layering exists so each concern can change independently: swapping storage
touches only `store/`; changing validation rules touches only `validation/`;
a new UI framework decision (e.g. adding routing) wouldn't need to touch
`api/` or `hooks/` at all.

## Key trade-offs

- **lowdb over a real database.** Simpler for local dev and reviewing, at
  the cost of no real concurrent-write safety and the whole dataset living
  in memory. Fine for a notes app's scale; would not scale to many
  concurrent users without migrating the `store/` module.
- **Soft delete, no trash UI.** The `deletedAt` field exists on the Note
  model so a trash/restore flow (bonus) can be added later without a data
  migration, but no restore UI was built — deleting is currently one-way
  from the user's perspective, per the brief's core requirement.
- **Markdown over rich text.** Faster to implement correctly; the cost is
  no inline formatting toolbar (bold/italic buttons) — users write Markdown
  syntax directly, with a live preview toggle.
- **Optimistic updates use `invalidateQueries` on settle**, not just the
  optimistic write — this means every mutation still does one real refetch
  after it resolves, trading a bit of network traffic for guaranteed
  eventual consistency with the server, rather than trusting the optimistic
  patch to be exactly right forever.
- **Bonus features were explicitly scoped out** of this pass (see brief:
  "attempt only if time permits") to keep focus on a polished, working core
  slice rather than a wider but thinner surface.

## What I'd do differently with more time

- Real database (Postgres via Prisma, or MongoDB) with proper indexes for
  search instead of an in-memory `.filter()`/`.includes()` scan.
- Full-text search (e.g. via SQLite FTS5 or a search index) instead of
  substring matching, for relevance ranking and typo tolerance.
- E2E tests (Playwright) covering the optimistic-update-then-rollback path
  against a real (simulated-failing) server, which is hard to fully verify
  with component/unit tests alone.
- Conflict handling for editing the same note in two tabs (currently
  last-write-wins via the debounced autosave).

## Known issues / limitations

- No authentication — all notes are global/shared, per the "skip bonus"
  scope decision for this pass.
- lowdb's whole-file read/write means very large numbers of notes
  (tens of thousands+) would need a real DB before this approach holds up.
- Optimistic note IDs are prefixed `optimistic-` and briefly visible if a
  mutation is slow; they're replaced by the real ID on refetch.
- **Deployed backend (Render free tier) has an ephemeral filesystem** —
  data resets on redeploy/restart, and the service spins down after
  inactivity (first request afterward can take 30–60s). Both are free-tier
  hosting constraints, not application bugs; see the "What I'd do
  differently" section for the production fix (a real database).

## Testing approach

- **Backend:** integration tests (Vitest + Supertest) hit the real Express
  app end-to-end per request — no mocking of Express internals — covering
  create/validate, search, tag filter, sort, pagination, update (partial +
  `updatedAt` bump), soft delete, 404s, and the tags-with-counts endpoint.
- **Frontend:** a mix of hook tests (debounce timing, using fake timers)
  and component tests (React Testing Library) for the pieces with the most
  behavior worth locking in — the confirm dialog's accessibility/keyboard
  behavior, and search-term highlighting in the note list.
- Given the 2–4 day scope, tests target logic and behavior most likely to
  regress silently (debounce timing, dialog focus/escape handling, sort/
  filter correctness) rather than aiming for exhaustive coverage.

## Setup and run instructions (fresh clone)

Requires Node 18+.

### 1. Backend

```bash
cd backend
npm install
npm run dev       # starts on http://localhost:4000
```

Run backend tests: `npm test`

### 2. Frontend

In a second terminal:

```bash
cd frontend
npm install
npm run dev        # starts on http://localhost:5173
```

The Vite dev server proxies `/api/*` to `http://localhost:4000` (see
`vite.config.ts`), so the frontend never needs a hardcoded backend URL in
development.

Run frontend tests: `npm test`

### 3. Production build

```bash
cd backend && npm run build && npm start   # serves API on PORT (default 4000)
cd frontend && npm run build               # outputs static files to frontend/dist
```

For deployment, serve `frontend/dist` from any static host (Vercel/Netlify)
and point its API calls at the deployed backend URL by setting the
`VITE_API_URL` build-time env var (see `frontend/.env.example`).

### Deploying (Render + Vercel)

**Backend → Render:** connect this repo, root directory `backend` (a
`render.yaml` is included at the repo root for one-click Blueprint setup).
Build command `npm install && npm run build`, start command `npm start`.

> ⚠️ Render's free tier uses an ephemeral filesystem — `backend/data/db.json`
> resets on every deploy/restart. Fine for a demo link; for real persistence,
> add a paid Render Disk mounted at `backend/data`, or swap the store for a
> hosted DB (see "What I'd do differently" above).

**Frontend → Vercel:** connect this repo, root directory `frontend`,
framework preset **Vite**. Add an environment variable
`VITE_API_URL=https://<your-render-backend-url>` in Vercel's project
settings before building.

## Keyboard shortcuts

| Shortcut | Action |
|---|---|
| `N` | New note |
| `/` | Focus search |
| `Esc` | Blur current field / close dialog |

## Bonus features attempted

None in this pass — intentionally deferred per project scope discussion to
focus on a polished, fully-working core slice. `deletedAt` is reserved on
the data model as the one piece of forward-compatible groundwork for a
future trash/restore feature.# Notes App

A full-stack notes app: search, tag, sort, and edit notes with Markdown content,
autosave, and optimistic UI updates.

## Live demo

- **Frontend:** https://notes-app-psi-lime.vercel.app/
- **Backend API:** https://notes-app-y6zn.onrender.com

> ⚠️ The backend is deployed on Render's free tier, which does two things
> worth knowing before testing: (1) it spins down when idle, so the first
> request after inactivity can take 30–60s to wake up; (2) it uses an
> ephemeral filesystem, so the JSON data file resets on every redeploy —
> notes created during testing won't persist indefinitely. See "Known
> issues" below for more detail.

## Tech stack & why

| Layer | Choice | Why |
|---|---|---|
| Backend framework | Express + TypeScript | Brief allows Express/Fastify/Nest; Express is the simplest fit for six small REST endpoints — no need for Nest's DI/module ceremony here. |
| Backend storage | [lowdb](https://github.com/typicode/lowdb) (JSON file) | Brief explicitly allows "in-file JSON... keep it simple." The store is isolated in one module (`src/store/db.ts`) behind a plain-function API, so swapping to MongoDB/Postgres later means rewriting that one file, not the app. |
| Validation | [Zod](https://zod.dev) | Gives field-level, human-readable error messages (the brief asks for "clear, actionable" errors) with almost no boilerplate, and the inferred TS types keep validation and typing in sync automatically. |
| Frontend framework | React + TypeScript (Vite) | Preferred stack per brief. Vite over CRA for fast dev server / HMR. |
| Server state | [TanStack Query](https://tanstack.com/query) | Notes are server-owned data — Query gives caching, refetching, loading/error states, and (critically) the mutation lifecycle hooks (`onMutate`/`onError`/`onSettled`) needed for optimistic updates with rollback, essentially for free. |
| UI state | [Zustand](https://github.com/pmndrs/zustand) | Search text, active tag, sort, selection — none of this is server data. Keeping it in a separate, tiny store (instead of e.g. Redux) avoids the common anti-pattern of duplicating server data into global state and manually re-syncing it. |
| Styling | Tailwind CSS v4 | Fast to build a distinctive, responsive design without hand-rolling a CSS architecture. |
| Content format | **Markdown** | Simpler to implement well (a textarea + a renderer) than a robust WYSIWYG rich-text editor, and Markdown source is trivially portable/exportable later. Rendered via `react-markdown`. |

## Architecture overview

```
backend/
  src/
    routes/         → Express routers (HTTP verb → controller)
    controllers/     → HTTP ⇄ domain translation, no business logic
    services/        → business logic: search/filter/sort/pagination, CRUD
    store/           → the only file that touches lowdb
    validation/       → Zod schemas (shared by create + update)
    middleware/       → centralized error handler (consistent error shape)
    __tests__/        → supertest integration tests against the real app

frontend/
  src/
    api/             → typed fetch wrapper + one function per endpoint
    hooks/            → useNotesQueries (React Query + optimistic updates),
                         useDebouncedValue, useOnlineStatus, useKeyboardShortcuts
    store/            → Zustand store for UI-only state
    components/        → presentational components
    App.tsx            → composition root
```

The layering exists so each concern can change independently: swapping storage
touches only `store/`; changing validation rules touches only `validation/`;
a new UI framework decision (e.g. adding routing) wouldn't need to touch
`api/` or `hooks/` at all.

## Key trade-offs

- **lowdb over a real database.** Simpler for local dev and reviewing, at
  the cost of no real concurrent-write safety and the whole dataset living
  in memory. Fine for a notes app's scale; would not scale to many
  concurrent users without migrating the `store/` module.
- **Soft delete, no trash UI.** The `deletedAt` field exists on the Note
  model so a trash/restore flow (bonus) can be added later without a data
  migration, but no restore UI was built — deleting is currently one-way
  from the user's perspective, per the brief's core requirement.
- **Markdown over rich text.** Faster to implement correctly; the cost is
  no inline formatting toolbar (bold/italic buttons) — users write Markdown
  syntax directly, with a live preview toggle.
- **Optimistic updates use `invalidateQueries` on settle**, not just the
  optimistic write — this means every mutation still does one real refetch
  after it resolves, trading a bit of network traffic for guaranteed
  eventual consistency with the server, rather than trusting the optimistic
  patch to be exactly right forever.
- **Bonus features were explicitly scoped out** of this pass (see brief:
  "attempt only if time permits") to keep focus on a polished, working core
  slice rather than a wider but thinner surface.

## What I'd do differently with more time

- Real database (Postgres via Prisma, or MongoDB) with proper indexes for
  search instead of an in-memory `.filter()`/`.includes()` scan.
- Full-text search (e.g. via SQLite FTS5 or a search index) instead of
  substring matching, for relevance ranking and typo tolerance.
- E2E tests (Playwright) covering the optimistic-update-then-rollback path
  against a real (simulated-failing) server, which is hard to fully verify
  with component/unit tests alone.
- Conflict handling for editing the same note in two tabs (currently
  last-write-wins via the debounced autosave).

## Known issues / limitations

- No authentication — all notes are global/shared, per the "skip bonus"
  scope decision for this pass.
- lowdb's whole-file read/write means very large numbers of notes
  (tens of thousands+) would need a real DB before this approach holds up.
- Optimistic note IDs are prefixed `optimistic-` and briefly visible if a
  mutation is slow; they're replaced by the real ID on refetch.
- **Deployed backend (Render free tier) has an ephemeral filesystem** —
  data resets on redeploy/restart, and the service spins down after
  inactivity (first request afterward can take 30–60s). Both are free-tier
  hosting constraints, not application bugs; see the "What I'd do
  differently" section for the production fix (a real database).

## Testing approach

- **Backend:** integration tests (Vitest + Supertest) hit the real Express
  app end-to-end per request — no mocking of Express internals — covering
  create/validate, search, tag filter, sort, pagination, update (partial +
  `updatedAt` bump), soft delete, 404s, and the tags-with-counts endpoint.
- **Frontend:** a mix of hook tests (debounce timing, using fake timers)
  and component tests (React Testing Library) for the pieces with the most
  behavior worth locking in — the confirm dialog's accessibility/keyboard
  behavior, and search-term highlighting in the note list.
- Given the 2–4 day scope, tests target logic and behavior most likely to
  regress silently (debounce timing, dialog focus/escape handling, sort/
  filter correctness) rather than aiming for exhaustive coverage.

## Setup and run instructions (fresh clone)

Requires Node 18+.

### 1. Backend

```bash
cd backend
npm install
npm run dev       # starts on http://localhost:4000
```

Run backend tests: `npm test`

### 2. Frontend

In a second terminal:

```bash
cd frontend
npm install
npm run dev        # starts on http://localhost:5173
```

The Vite dev server proxies `/api/*` to `http://localhost:4000` (see
`vite.config.ts`), so the frontend never needs a hardcoded backend URL in
development.

Run frontend tests: `npm test`

### 3. Production build

```bash
cd backend && npm run build && npm start   # serves API on PORT (default 4000)
cd frontend && npm run build               # outputs static files to frontend/dist
```

For deployment, serve `frontend/dist` from any static host (Vercel/Netlify)
and point its API calls at the deployed backend URL by setting the
`VITE_API_URL` build-time env var (see `frontend/.env.example`).

### Deploying (Render + Vercel)

**Backend → Render:** connect this repo, root directory `backend` (a
`render.yaml` is included at the repo root for one-click Blueprint setup).
Build command `npm install && npm run build`, start command `npm start`.

> ⚠️ Render's free tier uses an ephemeral filesystem — `backend/data/db.json`
> resets on every deploy/restart. Fine for a demo link; for real persistence,
> add a paid Render Disk mounted at `backend/data`, or swap the store for a
> hosted DB (see "What I'd do differently" above).

**Frontend → Vercel:** connect this repo, root directory `frontend`,
framework preset **Vite**. Add an environment variable
`VITE_API_URL=https://<your-render-backend-url>` in Vercel's project
settings before building.

## Keyboard shortcuts

| Shortcut | Action |
|---|---|
| `N` | New note |
| `/` | Focus search |
| `Esc` | Blur current field / close dialog |

## Bonus features attempted

None in this pass — intentionally deferred per project scope discussion to
focus on a polished, fully-working core slice. `deletedAt` is reserved on
the data model as the one piece of forward-compatible groundwork for a
future trash/restore feature.