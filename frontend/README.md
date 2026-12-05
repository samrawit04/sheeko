# Frontend

Next.js app for Tisema ("Konjo Shop" disguise). All data is mock data for now.

```bash
npm install
npm run dev   # http://localhost:3000        survivor app
              # http://localhost:3000/staff  caseworker dashboard
```

Demo PINs: shop `1111` · safe `2580` · emergency `9999` · demo case code `ROSE-47-SUN`

## Who owns what

| Folder | Owner | Features |
| --- | --- | --- |
| `components/App.tsx`, `features/disguise/` | Person 1 | PIN lock, shop, quick exit (button + Esc), support home, inactivity lock |
| `features/report/` | Person 2 | Anonymous report, case code, counselor chat |
| `features/ai/` | Person 3 | AI counselor match, AI assistant |
| `features/help/`, `features/staff/` | Person 4 | Urgent help + silent alert, in person, caseworker dashboard |

- `lib/types.ts` is the shared contract. Change it only after telling the team.
- `lib/api.ts` is the **mock API**. Replace your own functions with real `fetch()` calls to the backend; the screens don't need to change.
- `lib/mock.ts` holds all fictional data. Person 4 replaces `SERVICES` with the verified list.

## PINs

- **Shopping PIN = `1111` for everyone**, shown at the bottom of the PIN screen. It opens the shop (the PIN she can give anyone).
- **First visit, once:** "ሚስጥራዊ የይለፍ ቃል አስገቢ" — she enters her own 4-digit **secret PIN** (not 1111). It opens the help screens.
- **After that:** only the PIN screen. `1111` → shop. Her secret PIN → help. Anything else → "Wrong number".
- **Storage (`lib/pinStore.ts`, Option A):** the secret PIN is never stored (it is the key to an encrypted record). 5 wrong tries → 1 minute pause. **Forgot passcode?** → back to the first-visit screen.
- **Demo mode** (`NEXT_PUBLIC_DEMO_MODE=true`): hint shows shop `1111` · safe `2580` · emergency `9999`.

## Languages

Amharic (default) · English · Afaan Oromoo · Tigrinya, switched from the selector in the header, PIN screen and staff dashboard.

- Write UI text in Amharic and wrap it: `const t = useT();` then `t('አስቸኳይ እርዳታ')` or `t('{n} ዕቃዎች', { n })`.
- Add the English, Afaan Oromoo and Tigrinya for each new text in `lib/translations.json`, then run `npm run i18n:check` (it must show 0 problems).
- Never translate what she or a counsellor wrote: only app text goes through `t()`.
- The chosen language is kept in memory only (no localStorage), like everything else.
- `translate="no"` on the page stops Chrome from auto-translating it.
- Afaan Oromoo and Tigrinya text needs a review by native speakers before real use.

## Safety rules in the code

- One route (`/`) for the whole survivor app, so the URL and history never show support screens.
- Nothing stored in the browser (no localStorage, cookies or IndexedDB). Exit wipes all screen state.
- Location is used only on the phone to sort the service list.
