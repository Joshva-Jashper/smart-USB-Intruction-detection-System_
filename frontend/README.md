# USB Guard — dashboard frontend

The source for the web dashboard (`../index.html`). The Python backend is **not**
changed: `server.py` / `server_linux.py` keep serving `index.html` at `/` and the
same API:

| Endpoint | Method | Used for |
| --- | --- | --- |
| `/devices` | GET | Polled every few seconds (3 s default, set it in Settings) |
| `/device/<id>/action` | POST `{"action": "allow" \| "block" \| "remove"}` | Allow, Block and Remove buttons |

You don't need Node to *run* the project. The built `index.html` is a single
self-contained file (JS, CSS and fonts inlined, no CDN), so it also works offline.

## Stack

React 19 + TypeScript + Vite, Tailwind CSS v4, shadcn-style structure
(`components.json`, `@/` alias, `src/components/ui`, `src/lib/utils.ts`),
`motion` for animation and `lucide-react` for icons.

```
src/
  components/ui/usb-guard-dashboard.tsx   main component: polling, change detection, actions, layout
  components/dashboard/                   pages: overview, devices, lookup, activity, protection, settings
                                          + device drawer, confirm dialog, shared primitives
  lib/api.ts                              client for the Flask API above
  lib/usb-vendors.ts                      offline VID reference (context only, never decides)
  hooks/use-local-state.ts                browser-persisted settings, labels, activity log
```

`legacy-index.html` is the previous dashboard, kept for reference.

## Editing the dashboard

```bash
cd frontend
npm install
npm run dev      # http://localhost:5173, proxies the API to http://127.0.0.1:8000
npm run build    # type-checks, builds, and writes ../index.html
```

On Linux the Flask port is random. Point the dev proxy at it with
`VITE_API_TARGET=http://127.0.0.1:<port> npm run dev`.

## What's stored in the browser only

Settings, device labels, watched IDs and the activity log are kept in
`localStorage`. The dashboard never writes to PostgreSQL except through the three
actions above.
