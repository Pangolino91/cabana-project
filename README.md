# Azure Cove Resort Map

A small full-stack TypeScript application for choosing and booking poolside cabanas. The browser gets all resort data from the REST API; it never reads map or guest files directly.

## Run

Install dependencies once, then start the frontend and backend together from the project root:

```bash
npm install
npm run start
```

Open [http://localhost:3000](http://localhost:3000). The booking state is intentionally held in memory, so restarting the server resets availability.

To use alternative input files, pass their paths through the same command:

```bash
npm run start -- --map ./my-map.ascii --bookings ./my-bookings.json
```

## Use

Click a gold cabana, enter a room number and the matching guest name (for example `101` / `Alice Smith`), then confirm. The cabana turns grey immediately. Invalid guest details and attempts to reserve an already-booked cabana receive a short message.

## API

- `GET /api/map` returns the parsed map and live availability for every cabana.
- `POST /api/bookings` accepts `{ "cabanaId", "room", "guestName" }`, validates the guest, and reserves an available cabana.

## Tests

```bash
npm test
```

The automated tests cover map parsing, guest validation, booking state changes, REST endpoints (including successful and conflicting bookings), and the UI's API/booking/map-refresh contract.

Run the browser end-to-end test with:

```bash
npm run test:e2e
```

It uses only Node.js built-ins: starts the actual app server on a temporary port, reads the map, books a cabana as `101` / `Alice Smith`, then confirms the updated map state and a conflicting second booking. The frontend behavior is additionally covered by the UI contract test in `npm test`.

## Design notes

The server is a single Express process that both exposes the API and serves the static UI, which keeps startup to one command and avoids frontend/backend coordination. Map cells are returned as explicit coordinates rather than exposing the input file, allowing the UI to be entirely API-driven. Booking state is a simple in-memory set because persistence was intentionally out of scope. The UI uses plain browser JavaScript to keep the implementation compact and dependency-light.

## Screenshot

`screenshot.png` shows the map view running locally.
