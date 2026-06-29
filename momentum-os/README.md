# Momentum OS — v1 (Action Engine)

This is the trimmed v1 scaffold from Phase 4: the Action Engine with the
Eisenhower Matrix, 2-Minute Rule, 5-Second Rule, and Pomodoro/Deep Work
sessions, plus a structured-output AI coach. It corresponds to the
architecture in Phase 2 and the UI in Phase 3.

## Setup

```bash
npm install
cp .env.example .env       # fill in DATABASE_URL, OPENAI_API_KEY, Clerk keys
npm run db:generate
npm run db:migrate
npm run dev
```

## What's here

- `prisma/schema.prisma` — core schema (User, Task, FocusSession) plus the
  `FrameworkDefinition` / `FrameworkEntry` extensibility tables for v2.
- `app/api/` — tasks CRUD, the pre-bucketed matrix view, focus sessions,
  the AI coach chat + weekly report endpoints, and the generic
  `/api/frameworks/:key/entries` route for v2 frameworks.
- `lib/ai-coach.ts` — the orchestration logic: deterministic context
  assembly, one structured LLM call, then the server (not the model)
  applies any task changes.
- `lib/weekly-report.ts` — same cost-discipline pattern: stats are plain
  SQL/JS, one LLM call only for the narrative wrap-up.
- `lib/matrix.ts` — the Eisenhower bucketing logic, extracted from the
  route so it's unit-testable without a database.
- `tests/matrix.test.ts` — run with `npm test` (vitest). Covers all four
  quadrants plus the unsorted edge case (missing urgency/importance).
- `components/ui/` — the five shared primitives (TaskPill, FrameworkCard,
  CoachBar, SessionTimer, and FrameworkCard) every framework renders into.
- `components/frameworks/eisenhower/` — the only framework-specific
  component in v1; everything else composes the shared primitives directly.
- `app/(dashboard)/action/page.tsx` — the dashboard from the Phase 3 mockup.

## Adding a v2 framework (e.g. Feynman, Premortem)

1. Insert a row into `framework_definitions` (key, name, engine, tiers).
2. Build a component under `components/frameworks/<name>/` using the
   existing `FrameworkCard` / `TaskPill` primitives.
3. Read/write its data via `GET`/`POST /api/frameworks/:key/entries` into
   `framework_entries.payload` — this route is generic and already scaffolded,
   gated by the framework's `enabledTiers`.

No core schema or API changes required — this is the extensibility the
Phase 2 design was built around.

## Not included in this scaffold

- Clerk webhook for user sync (currently lazy-upserts on first request)
- A cron trigger for `lib/weekly-report.ts` (the function and endpoint
  exist; nothing calls it on a schedule yet — wire up a Vercel Cron job
  hitting `/api/ai/coach/weekly-report` per user)
- Stripe billing
- Rate limiting on the AI coach endpoint — add this before any real traffic;
  an unthrottled chat box against a paid LLM API is a cost risk
- The Focus/Learning/Strategic/Growth engines (intentionally deferred — see
  Phase 1 MVP scope discussion)
