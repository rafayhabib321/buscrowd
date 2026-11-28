# BusCrowd frontend

React + Vite + Tailwind + Leaflet (react-leaflet). Built from the 8-screen UI mockup.

## Run

```
cd frontend
npm install
npm run dev
```

Open the address it prints (usually http://localhost:5173).

## Demo mode (no backend needed)

With no `.env`, the app runs on built-in demo data (`src/mocks/data.js`) through a fake API
(`src/api/mock.js`) that returns the exact shapes in `docs/API.md`.

| Role      | Email                  | Password |
| --------- | ---------------------- | -------- |
| Conductor | ahmed@buscrowd.demo    | demo1234 |
| Admin     | admin@buscrowd.demo    | demo1234 |

Passengers need no login.

## Connecting the real backend

1. Copy `.env.example` to `.env`.
2. Set `VITE_API_URL=http://localhost:5000` (the API address).
3. Restart `npm run dev`.

Nothing else changes: `src/api/http.js` calls the real endpoints from `docs/API.md`.
The backend must also allow CORS from the frontend address.

**Two things the backend needs that are not in the first API table:**
- `GET /api/stops` (list of all stops), used by the From/To search suggestions.
- `POST /api/admin/stops` and `POST /api/admin/buses`, used when saving a route with new stops or buses.

## Screens and routes

| URL                  | Screen                    | Who        |
| -------------------- | ------------------------- | ---------- |
| `/`                  | 01 Passenger home (map)   | Anyone     |
| `/routes/:id`        | 02 Route and stops        | Anyone     |
| `/search`            | 07 Find a route           | Anyone     |
| `/routes`, `/saved`  | Route list, saved routes  | Anyone     |
| `/login`             | 05 Login / request access | Anyone     |
| `/conductor`         | 04 Conductor              | Conductor  |
| `/conductor/sent`    | 03 Update published       | Conductor  |
| `/admin`             | 06 Admin dashboard        | Admin      |
| `/admin/routes/new`  | 08 Add route              | Admin      |
| `/admin/routes/:id`  | Edit route                | Admin      |

## Structure

```
src/
  api/         mock.js (fake API), http.js (real API), index.js (picks one)
  components/  shared UI: map, crowd bars, cards, forms, states
  context/     AuthContext (login, token in localStorage)
  hooks/       useAsync (loading/error/refresh), useNetwork, useSavedRoutes
  lib/         crowd levels, route helpers, clock (server time), map pin icons
  mocks/       demo data
  pages/       passenger screens, conductor/, admin/
```

## Notes

- Map tiles come from OpenStreetMap (free, no key). Positions are approximate: a bus sits on the stop its conductor picked.
- Passenger screens refresh every 45 seconds. "Outdated" comes from the server flag (30 minutes).
- Saved routes are stored in the browser (`localStorage`), no account.
