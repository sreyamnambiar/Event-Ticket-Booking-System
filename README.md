# Doorlist: Event Ticket Booking System

A full-stack ticket booking app built as a TDD kata. Users register, browse upcoming events,
search and filter, book tickets and cancel bookings. Admins manage events and seats.

- **Backend:** Node.js, TypeScript, Express, PostgreSQL (`pg`), JWT auth, Zod validation
- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS 4, React Router
- **Tests:** Jest + Supertest (backend), Vitest + Testing Library (frontend)

![Events page](docs/screenshots/02-events.png)

## Running it locally

Use Node.js 22.24.x, as pinned in [`.node-version`](.node-version). The backend connects to a PostgreSQL database through `DATABASE_URL`.

### 1. Backend

```bash
cd backend
npm install
cp .env.example .env        # edit JWT_SECRET, ADMIN_EMAIL, ADMIN_PASSWORD if you like
npm run seed:demo           # optional: adds 5 sample events
npm run dev                 # API on http://localhost:4000
```

Set `DATABASE_URL` in `backend/.env` to a local PostgreSQL database or a Neon connection string before starting.
The schema is created automatically on startup.
If `ADMIN_EMAIL` and `ADMIN_PASSWORD` are set, that admin account is created on start-up.
Public registration can only create normal users.

### 2. Frontend

```bash
cd frontend
npm install
npm run dev                 # app on http://localhost:5173
```

In development Vite forwards `/api` to `http://localhost:4000`, so there is no CORS setup to do.
Log in with the admin from your `.env` (default `admin@example.com` / `Admin@12345`) to see the admin controls,
or register a normal account.

## Free-tier deployment (Vercel + Render + Neon)

The frontend is a Vercel Hobby static site, the API runs on a Render Free web service, and Neon Free
hosts PostgreSQL. This avoids relying on ephemeral filesystems for booking data. Free plans have
usage limits and the Render API can sleep when idle; see the current [Vercel Hobby](https://vercel.com/docs/plans/hobby),
[Render Free](https://render.com/docs/free), and [Neon Free](https://neon.com/docs/introduction/plans) limits.

1. Create a Neon Free project and copy its pooled PostgreSQL connection string. Keep it private.
2. In Render, create a Blueprint from this repository using [`render.yaml`](render.yaml). Set
   `DATABASE_URL`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD` in the Render dashboard; the Blueprint
   generates `JWT_SECRET`. The API service uses the free plan and does not store database data locally.
3. Deploy the API and copy its `onrender.com` origin.
4. In Vercel, import this repository and set the project root directory to `frontend`.
5. Add `VITE_API_URL` to Vercel project settings with the Render API origin, without a trailing
   slash. The `frontend/vercel.json` rewrite supports client-side routes.
6. To seed demo events, set `DATABASE_URL` locally in `backend/.env` and run `npm run seed:demo`.
   Do not commit `.env` or paste database credentials into chat.

Existing data in a previous local SQLite database is not copied automatically to PostgreSQL.
Import it explicitly if it needs to be retained.

### 3. Tests

```bash
cd backend && npm test               # or: npm run test:coverage
cd frontend && npm test
```

The full results are in [docs/test-report.md](docs/test-report.md).

| Suite | Tests | Notes |
|---|---|---|
| Backend | 98 passing | statements 92.7%, lines 94.8%, branches 75.0% |
| Frontend | 21 passing | API URL config, event helpers, ticket card, booking dialog |

## API

All endpoints except register and login need `Authorization: Bearer <token>`.
Errors always look like `{ "error": { "code": "...", "message": "..." } }`.

| Method and path | Who | What it does |
|---|---|---|
| `POST /api/auth/register` | anyone | Create a user account |
| `POST /api/auth/login` | anyone | Returns `{ token, user }` |
| `GET /api/events` | logged in | Upcoming events, soonest first |
| `GET /api/events/search` | logged in | Filter by `name`, `venue`, `category`, `from`, `to`, `minPrice`, `maxPrice` |
| `POST /api/events` | admin | Create an event |
| `PUT /api/events/:id` | admin | Update event details (not seats) |
| `DELETE /api/events/:id` | admin | Delete an event |
| `POST /api/events/:id/add-seats` | admin | Body `{ "seats": 50 }` |
| `POST /api/events/:id/book` | logged in | Body `{ "tickets": 2 }` |
| `GET /api/bookings/me` | logged in | Your bookings, newest first |
| `POST /api/bookings/:id/cancel` | owner only | Cancel a booking |

### Business rules and the choices I made where the brief was open

- **Event code** is unique, compared case-insensitively. Creating or updating into a duplicate returns `409 EVENT_CODE_TAKEN`.
- **Ticket count** must be a whole number of at least 1. Malformed values return `400`. Asking for more than the seats left returns `409 NOT_ENOUGH_SEATS`. Seats never change on a rejected request.
- **Seats are taken with a guarded `UPDATE ... WHERE seats_available >= n` inside a transaction**, so two people can never book the last seat.
- **Past events:** an event is "started" at its exact start time. It cannot be booked or have a booking cancelled (`409 EVENT_ALREADY_STARTED`), and it drops out of the event lists. New events must be in the future.
- **Booking record** stores user, event, tickets, total price (price at booking time x tickets), booking time and status. Prices are held as integer cents so totals have no floating point error.
- **Cancellation:** only the owner (even admins cannot cancel for others), only before the event starts, only once. The tickets go back to the event.
- **Seats are not editable through `PUT`.** Admins use `add-seats`, which keeps a single, clear way to change capacity.
- **Deleting an event** is refused (`409 EVENT_HAS_BOOKINGS`) while it has confirmed bookings. Cancelled bookings are removed with the event.
- **Admins** are never created through the API. They are seeded from environment variables.
- **Search** only returns upcoming events, and `%` and `_` in a search are treated as plain text.

## Project layout

```
backend/src
  routes/         HTTP only: parse, call a service, send the response
  services/       business rules (auth, events, bookings)
  repositories/   SQL lives here and nowhere else
  domain/         types and small pure helpers (money, event state)
  middleware/     JWT auth, admin check, error handling
  validation/     Zod schemas
backend/tests     API tests (Supertest) and unit tests
frontend/src
  api/            typed fetch client
  auth/           login state
  components/     ticket card, dialogs, filters, toasts
  pages/          events, my bookings, login and register
  lib/            pure helpers with unit tests
```

Design notes for the SOLID principles: services receive their repositories, the clock and the
transaction runner through constructors (dependency inversion), so tests swap in a fake clock
and a pg-mem PostgreSQL-compatible database. Each class has one job (single responsibility), and
the app is wired together in one place, `backend/src/app.ts`.

## Screenshots

| | |
|---|---|
| ![Login](docs/screenshots/01-login.png) | ![Booking dialog](docs/screenshots/03-book-dialog.png) |
| ![Search](docs/screenshots/05-search.png) | ![My bookings](docs/screenshots/06-my-bookings.png) |
| ![Admin view](docs/screenshots/08-admin-events.png) | ![Mobile](docs/screenshots/07-mobile-events.png) |

## How the history reads

The git log follows red, green, refactor. Each feature starts with a `test(...)` commit where the
new tests fail, followed by a `feat(...)` commit that makes them pass. Examples:
`test(auth)` then `feat(auth)`, `test(events)` then `feat(events)`, `test(bookings)` then `feat(bookings)`.
The events commit deliberately left one test red until bookings existed, and the booking commit fixed it.

## My AI Usage

**Tools used:** Claude (Anthropic), through the Claude desktop app, and GitHub Copilot using the VS Code/Copilot SDK.

**How I used them:**
- Claude planned the architecture and helped build the backend test-first. It wrote failing tests, implementation code, and the React frontend and visual design. Changes were committed using AI co-author trailers.
- Claude generated screenshots and the initial README/test report.
- Claude encountered and helped resolve issues including the ts-jest/TypeScript setup, Zod enum changes, a test expectation that named a city in the venue rather than the event name, a foreign-key issue when deleting events with cancelled bookings, and an oversized ticket stub found in screenshots.
- GitHub Copilot installed the project dependencies, configured the local environment, seeded the demo database, and
  started the backend and frontend for verification. It also migrated persistence from SQLite to PostgreSQL,
  added PostgreSQL-backed tests and configurable frontend API URLs, and prepared the free-tier deployment config.

**My reflection:**

> TODO (write this in your own words before submitting): what you reviewed or changed yourself,
> what you checked by running the app, what AI was good at here, where it needed correcting,
> and what you would do differently. Be ready to talk through the code in the interview.

Before submission, place the complete, unedited exports for every AI session used on this assessment in
the [`prompts/`](prompts/) folder. Do not summarize or rewrite them. Credentials, personal information,
and local file paths may be redacted.

## Not done

- No live deployment link.
- No pagination on the event list.
- Tokens are kept in `localStorage`, which is simple but exposed to XSS. An httpOnly cookie would be the next step.
