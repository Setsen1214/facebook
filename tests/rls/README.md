# RLS tests

Row Level Security tests run against the local Supabase stack with real JWTs (AC-M0-08).

## Run

```sh
supabase start          # once; needs Docker
npm run test:rls        # all files in tests/rls
npx vitest run -c vitest.rls.config.ts tests/rls/feature-flags.rls.test.ts   # one file
```

Files run one at a time (`fileParallelism: false`) because they share the database.

## Harness (`tests/rls/harness/`)

| File | Exports | Purpose |
|---|---|---|
| `admin.ts` | `stack()`, `admin()`, `anon()`, `withToken()`, `sql()` | Stack URL and keys, service-role client, anon client, raw SQL through pg-meta (`/pg/query`, local only). |
| `users.ts` | `PERSONAS`, `ensureUser()`, `ensureAllUsers()`, `emailOf()`, `TEST_PASSWORD` | Creates one confirmed auth user per persona (idempotent). |
| `as.ts` | `as(actor)`, `tokenFor(persona)`, `asAal1(persona)`, `claims()` | Signs the persona in with `signInWithPassword` on the local stack and returns a client carrying its JWT. Staff personas (moderator, admin) are upgraded to aal2 with a fresh TOTP factor, because the DB grants staff powers only at aal2. `asAal1()` skips the TOTP step. `as("anon")` returns the anon client. |
| `mfa.ts` | `upgradeToAal2()` | Deletes old factors, enrolls TOTP, verifies a code, returns the aal2 token. |
| `fresh.ts` | `freshUser()`, `dropUser()` | Throwaway confirmed Main user for destructive tests; cleanup. |
| `social.ts` | `socialUser()`, `socialUsers()`, `postAs()`, `seedPost()`, `follow()`, `block()`, `dropAll()`, `ids()` | M2 fixtures: throwaway users (verified by default, any birthdate), posts, graph rows. Dropping the profile cascades their M2 content. |

Personas: `anon`, `user_main`, `user_main_verified`, `teen`, `parent`, `moderator`, `admin`.
Until T-M1-05 every persona is a plain `authenticated` user; T-M1-05 adds `user_roles` rows
(moderator, admin), the verified row and the teen/parent spaces.

Config: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` and `SUPABASE_SERVICE_ROLE_KEY`
from the environment (CI), else `supabase status -o json` (local). The harness never reads
`src/config/env.ts`.

## Writing a test

```ts
import { as } from "./harness/as";

const db = await as("user_main");
const { data, error } = await db.from("feature_flags").select("name, enabled");
```

- Each table gets `<table>.rls.test.ts` with the matrix: owner, other user, anon and, where relevant,
  unverified, teen, parent, moderator, admin.
- Reads that must be hidden: expect zero rows. Writes that must fail: expect an error
  (`42501` permission denied, or an RLS violation) or zero affected rows.
- Use a unique key per run (for example a random scope) so reruns do not collide.
- Use `admin()` or `sql()` only for setup and to check the stored result, never as the actor under test.
