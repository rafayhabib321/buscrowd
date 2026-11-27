# BusCrowd Project Plan (v2)

Nov 25, 2026 · @Ray

## Summary

BusCrowd shows Karachi passengers where a bus is heading and how crowded it is, using updates posted only by verified conductors. There is no real GPS: a bus appears on the map at the stop its conductor says it is near.

What changed since the proposal:

- Only conductors update crowding. Passengers do not report and do not have accounts.
- Login exists only for conductors and admins.
- A demo map is now a must-have: route line, stops and bus pins.
- Every bus shows its direction, for example "Towards Malir".
- Admins can add a route with its stops and coordinates.
- Search has two levels: by route or stop name (must), and From/To (should).
- The mockup now has 8 screens, linked below.

## Roles and rules

There are two account roles, conductor and admin. Passengers never log in.

| Role | Account | What they can do |
| --- | --- | --- |
| Passenger | None | Browse and search routes, see the map, see each bus's crowd level, direction and age, save routes on their own device |
| Conductor | Yes, approved by an admin | Log in, pick the assigned bus, post a crowd level and the near stop, view own history, undo within 60 seconds |
| Admin | Yes | Manage routes, stops and buses, approve or disable conductors, review the update log and flagged updates, view stats |

Rules that apply everywhere:

- The server sets every timestamp, never the client.
- An update older than 30 minutes shows as "Outdated" for passengers. Old updates are kept for admin stats.
- Only approved conductors can post, and only for their assigned bus.
- Demo data is labeled as demo data.

## Must have

These carry the grade, so they come first.

- **Demo map:** route line, numbered stops and bus pins colored by crowd level. Tapping a stop shows its name; tapping a bus shows its details.
- **Direction on every bus:** "Towards Malir" on cards and map pins. This answers "where is this bus going?".
- **Public read API:** routes, route details, and the latest status and near stop per bus. No login.
- **Search by route or stop name.**
- **Conductor update:** bus, crowd level and near stop (required), with a server timestamp. History list and a 60-second undo.
- **Authentication:** bcrypt password hashing, JWT, role-based access on both the API and the React routes. Conductors register as pending and an admin approves them.
- **Stale logic on the server:** older than 30 minutes means Outdated.
- **Admin CRUD:** routes with ordered stops and coordinates, buses, conductor approval, update log.
- **Seed script** with demo routes, stops, buses and updates.
- **Quality items:** loading, error and empty states, form validation, a few Jest tests, a Postman collection, Docker, deployment, and GitHub history from every member.

## Should have

Cheap to build and they make the demo stronger. Do them after the must-haves work end to end.

- **From/To search** (screen 07): routes that go from one stop to another, with buses, direction and crowd level.
- **Filters:** least crowded, updated in the last 10 minutes.
- **Auto-refresh:** poll every 30 to 60 seconds, no WebSockets.
- **Saved routes:** kept in `localStorage`, no account.
- **Flagged updates for admin:** no update for 45 minutes, or two devices logged into one bus.
- **Admin map picker:** click the map to fill a stop's latitude and longitude. Plain number inputs are the fallback.

## Not building

Each of these costs a week for little return on a semester project.

- Real GPS or live vehicle tracking
- WebSockets and push notifications
- Crowd prediction
- Ratings and reviews
- Urdu and right-to-left layout
- Passenger accounts and passenger reports

## Demo map approach

The map is a real Leaflet map with OpenStreetMap tiles, and bus positions come from conductor updates, not GPS.

1. Use `react-leaflet` with OpenStreetMap tiles. It is free and needs no API key.
2. Every stop stores a name, latitude and longitude.
3. A route is an ordered list of stops. The route line is a polyline joining them in order.
4. A bus pin is placed on the stop the conductor picked as "near". Pins reuse the mockup's colored style as custom markers.
5. The map says "Positions are approximate, based on the conductor's last update", so the demo stays honest.

The mockup draws the map as an illustration because a mockup cannot load street tiles. In the real app it will look like normal Leaflet street maps, with the same layout around it.

## Data model and API contract

The frontend and backend should agree on this first. The frontend can mock these endpoints with static JSON until the real ones exist.

**Collections**

| Collection | Main fields |
| --- | --- |
| User | name, email, passwordHash, role (conductor or admin), status (pending, approved or disabled), assignedBus |
| Stop | name, lat, lng |
| Route | code, origin, destination, headsign ("Towards Malir"), stops (ordered list of stop ids), active |
| Bus | code, route, direction |
| Update | bus, route, level (empty, half, full, overloaded), nearStop, conductor, createdAt |

Updates are append-only. "Latest per bus" is a query with an index on bus and createdAt (newest first), not a stored field. Stops are their own collection so routes can share them, which From/To search needs.

**Endpoints**

| Method and path | Who | Purpose |
| --- | --- | --- |
| GET /api/routes (optional q) | Public | List and search routes |
| GET /api/routes/:id | Public | Route with ordered stops, buses, latest status and near stop |
| GET /api/search (from, to) | Public | Routes that go from one stop to another |
| GET /api/buses (route) | Public | Buses on a route with latest status |
| POST /api/auth/register | Public | Conductor access request (pending) |
| POST /api/auth/login | Public | Log in, returns JWT |
| POST /api/updates | Conductor | Post crowd level and near stop |
| GET /api/updates/mine | Conductor | Own update history |
| DELETE /api/updates/:id | Conductor | Undo within 60 seconds |
| POST, PUT, DELETE /api/admin/routes, /stops, /buses | Admin | Manage routes, stops and buses |
| PATCH /api/admin/conductors/:id | Admin | Approve, reject or disable |
| GET /api/admin/updates, /flagged, /stats | Admin | Update log, flagged updates, statistics |

The server decides if a status is Outdated (older than 30 minutes) and returns it with each bus.

## Screens in the mockup

The mockup has 8 screens, all blue-themed, with red kept only for "Overloaded". It is private until its owner shares it from the Share menu: [BusCrowd UI Mockup](https://claude.ai/artifact/YAW9AYzxCpFhvxEcPcVm6z).

| # | Screen | Who | Purpose |
| --- | --- | --- | --- |
| 01 | Passenger home | Passenger | Map with bus pins, routes near you, search and filters |
| 02 | Route and stops | Passenger | Route on the map, stops, buses with direction and source |
| 03 | Conductor update sent | Conductor | Confirmation after publishing, with undo |
| 04 | Conductor | Conductor | Pick bus, crowd level and near stop, then publish |
| 05 | Conductor login | Conductor, admin | Login and request access |
| 06 | Admin dashboard | Admin | Stats, approvals, flagged updates, crowding map, routes table |
| 07 | Find a route | Passenger | From/To search with results |
| 08 | Admin add route | Admin | Route details, ordered stops with coordinates, buses, map preview |

Known gap: the home screen's search box does not yet link to screen 07.

## Open questions for the group

The proposal still promises passenger reporting and passenger accounts, so the first item matters most.

- [ ] Update the submitted proposal to match: conductor-only updates, no passenger reports or accounts.
- [ ] Confirm the stack: React, Express, MongoDB with Mongoose, JWT, Jest, Docker. Has everyone used MongoDB yet?
- [ ] Agree the data model and API contract above before anyone builds.
- [ ] Split the work: frontend, backend and API, database and seed data, tests and deployment.
- [ ] Confirm the validity window: is 30 minutes right for "Outdated"?
- [ ] Decide where to deploy the frontend, API and database.
- [ ] Agree the deadline and the presentation date.
