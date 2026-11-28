# Spotted

Spot cars in the wild. Snap a photo, AI identifies the make and model, rates how rare it is, and adds it to your garage. Compete on the leaderboard.

Web app (installable to the home screen), built with Next.js, Supabase and Claude.

## How it works

- **Phone camera → `/api/identify`.** The browser shrinks the photo, then the server sends it to Claude, which returns make, model, year range, rarity and a fun fact as structured JSON.
- **Rarity → points:** Common 10, Uncommon 25, Rare 75, Epic 200, Legendary 500.
- **Players** are identified by a random token in an httpOnly cookie (no sign-up yet). Pick a nickname and go.
- **Cost guardrails:** each player gets `SPOTTED_DAILY_LIMIT` AI attempts per 24h (default 10), and the whole app is capped at `SPOTTED_GLOBAL_DAILY_LIMIT` (default 500). Non-car photos count, so nobody can spam the AI for free.
- **Database security:** tables have row-level security on and no grants. The server talks to Supabase only through `spotted_*` functions, and each one checks `SPOTTED_SERVER_KEY` (stored hashed in `private.app_config`). The publishable key alone can't read or write anything.
- **Privacy:** photos only appear in their owner's garage. The AI is told never to read license plates.

## Environment variables

| Name | Required | Notes |
|---|---|---|
| `ANTHROPIC_API_KEY` | yes | From console.anthropic.com |
| `SUPABASE_URL` | yes | Project URL |
| `SUPABASE_PUBLISHABLE_KEY` | yes | Publishable key (safe on its own; see above) |
| `SPOTTED_SERVER_KEY` | yes | Random secret; its SHA-256 must be in `private.app_config` |
| `SPOTTED_MODEL` | no | Defaults to `claude-opus-5-5`. `claude-haiku-5-5` is roughly 30-40x cheaper per photo |
| `SPOTTED_DAILY_LIMIT` | no | Per-player AI attempts per 24h, default 10 |
| `SPOTTED_GLOBAL_DAILY_LIMIT` | no | App-wide AI attempts per 24h, default 500 |
| `SPOTTED_MOCK_AI` | no | `1` returns fake results; only works in `next dev` |

## Local development

```bash
npm install
cp .env.example .env.local   # fill in values
npm run dev                  # http://localhost:3000
```

Set `SPOTTED_MOCK_AI=1` to try the whole flow without an Anthropic key.

## Database

Schema: `supabase/migrations/0001_spotted_initial_schema.sql`.
