# Auto-Researcher Agent

A self-directed research agent that takes any question, autonomously breaks it into sub-questions, searches the web, reads sources, and produces a structured analyst-quality report with citations — all streamed live to the UI.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 5000)
- `pnpm --filter @workspace/researcher run dev` — run the frontend (assigned port)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string
- Required env: `OPENAI_API_KEY` — OpenAI key for planning + synthesis
- Required env: `TAVILY_API_KEY` — Tavily key for web search

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Frontend: React + Vite + Tailwind CSS + shadcn/ui + Framer Motion
- API: Express 5
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod (`zod/v4`), `drizzle-zod`
- AI: OpenAI (gpt-4o-mini) for planning + synthesis
- Search: Tavily API for web search
- Markdown: react-markdown + remark-gfm
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)

## Where things live

- `lib/api-spec/openapi.yaml` — API contract source of truth
- `lib/db/src/schema/research.ts` — DB schema (research_sessions, research_steps)
- `artifacts/api-server/src/lib/researcher.ts` — core research agent loop
- `artifacts/api-server/src/routes/research.ts` — REST routes
- `artifacts/researcher/src/` — React frontend (pages: Home, Session)

## Architecture decisions

- Fire-and-forget async agent: POST /research/sessions returns immediately (201), agent runs in background. Frontend polls for updates every 2s.
- Research loop: GPT-4o-mini plans sub-questions → Tavily searches each → GPT-4o-mini synthesizes → structured markdown report saved to DB.
- Steps are persisted to DB as they happen so the UI can show live progress even on refresh.
- SSE was considered for streaming but polling keeps the implementation simple, stateless, and deployable.
- Tavily "advanced" search depth gives better page content extraction than basic.

## Product

- Home page: enter a research question, see example prompts, browse past sessions
- Session page: live reasoning trace with typed steps (thinking, searching, reading, synthesizing, done/error) that animate in as the agent works, then a full structured report with citations rendered in markdown

## User preferences

_Populate as you build — explicit user instructions worth remembering across sessions._

## Gotchas

- `drizzle-kit push` fails because enums were created via raw SQL before drizzle-kit could manage them. Tables exist and work — skip `push` on fresh environments and use `executeSql` for schema setup instead.
- `react-markdown` and `remark-gfm` must be installed as devDependencies in `@workspace/researcher`.
- Agent model is `gpt-4o-mini` (not gpt-4o) for cost efficiency on multi-step research loops.

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
