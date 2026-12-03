# Project structure (standard full-stack layout — Next.js + TypeScript)

Rule: every code file stays under 100 lines. If it grows, split it.

| Folder | What goes here | Rule |
|---|---|---|
| `src/app/` | Pages and layouts (App Router) | Pages only compose components; no business logic |
| `src/app/api/<resource>/route.ts` | API endpoints | Thin: parse input → call a service → return `ok()`/`fail()` |
| `src/server/services/` | Business logic, one file per resource (`todos.service.ts`) | Only place that talks to `server/db` |
| `src/server/db/` | Database client and queries | No HTTP code here |
| `src/server/validators/` | Input validation per resource (`todos.schema.ts`) | Every API input is validated |
| `src/server/http.ts` | `ok()` / `fail()` response helpers | All routes return the same shape |
| `src/components/ui/` | Reusable UI pieces (Button, Input, Card, Modal) | No data fetching |
| `src/components/layout/` | Header, Footer, Sidebar, Shell | |
| `src/components/features/<feature>/` | Components for one feature (`features/todos/TodoList.tsx`) | Can use hooks + lib/api-client |
| `src/hooks/` | React hooks (`useTodos.ts`) | One hook per file |
| `src/lib/` | Helpers: `api-client.ts`, `utils.ts`, constants | Pure functions, no React |
| `src/types/` | Shared TypeScript types (`api.ts`, `todo.ts`) | |
| `src/config/` | `site.ts` (name, links), `env.ts` (env vars) | Read env vars only here |
| `tests/unit/`, `tests/e2e/` | Tests mirroring `src/` | |
| `docs/claude/` | Brainstorm, spec, plan, review from the 5-step workflow | |

Request flow: component → hook → `lib/api-client` → `app/api/.../route.ts` → `server/services` → `server/db`
