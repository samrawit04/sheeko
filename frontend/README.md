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

## Safety rules in the code

- One route (`/`) for the whole survivor app, so the URL and history never show support screens.
- Nothing stored in the browser (no localStorage, cookies or IndexedDB). Exit wipes all screen state.
- Location is used only on the phone to sort the service list.
