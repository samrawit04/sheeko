# Person 4: Caseworker dashboard & alerts (F17, F6, F16)

Run: `npm run build && npm run db:migrate && npm run db:seed && npm run start:dev` (port from `.env`, 4000 locally).
Demo logins (fictional): `ewla` / `hotline`, password `demo1234`.

## Endpoints

| Method | Path | Auth | Body | Returns |
| --- | --- | --- | --- | --- |
| POST | /api/auth/login | public (10/min) | `{ username, password }` | `{ accessToken, expiresIn, caseworker }` |
| GET | /api/auth/me | token | | caseworker |
| GET | /api/dashboard/cases | token | | her org's cases + unassigned; urgent first, then high → low risk |
| GET | /api/dashboard/cases/:id | token | | case + `redacted`, `messages`, `notes`, `alerts` |
| POST | /api/dashboard/cases/:id/reply | token | `{ text }` | messages |
| PATCH | /api/dashboard/cases/:id | token | `{ status?, referTo?, serviceId?, note? }` | case |
| GET | /api/dashboard/alerts | token | | open alerts |
| POST | /api/dashboard/alerts/:id/ack | token | | `{ ok: true }` |
| POST | /api/alerts | public (5/min), optional `X-Case-Code` header | `{ source?, contacts?: string[] (≤3), location?: { lat, lng } }` | `{ sentTo }` |

Token header: `Authorization: Bearer <accessToken>` (8 h).

## Notes for the team

- **Global login guard.** Every route needs a caseworker token unless marked `@Public()`. Survivor routes (reports, chat, AI, services) must add `@Public()`.
- **No global `/api` prefix.** Routes put `api/` in the controller path, so existing calls (e.g. `/ai/...`) don't break.
- **Shared helpers** in `src/common/crypto.ts`: `encrypt`/`decrypt`/`encryptJson` for every `*_ciphertext` column, `hashCaseCode` for `cases.code_hmac`.
- **Report format** (`src/common/contract.ts`): Person 1 writes `reports.content_ciphertext = encryptJson({ reporter, harms, when, region, setting, story (redacted), wish })`. The dashboard reads it.
- **Statuses:** the DB uses `open/in_progress/referred/closed`; the API returns `received/reviewed/referred/closed` (frontend names).
- **Messages:** caseworker replies are saved with `sender = 'counsellor'`, so Person 3's chat shows them.
- **Organisations:** a caseworker sees her organisation's cases and unassigned ones; replying, updating or acknowledging an alert assigns the case to her organisation.
- **New migration** `AlertDetails1764950000000` adds `source`, `location_ciphertext`, `contacts_count`, `acknowledged_at`, `acknowledged_by` to `alerts`. Run `npm run db:migrate`.
- **Secrets:** `.env` needs `JWT_SECRET`, `ENCRYPTION_KEY`, `CASE_CODE_HMAC_SECRET` (see `.env.example`). The last two must be the same for everyone. Share privately, never in git.
- **SMS is mock only.** Phone numbers are never stored or logged.
