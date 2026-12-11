# Test report

Generated on 2026-12-11 by running the suites below.

| Suite | Command | Result |
|---|---|---|
| Backend (Jest + Supertest) | `cd backend && npm run test:coverage` | 98 passed, 0 failed (7 suites) |
| Frontend (Vitest + Testing Library) | `cd frontend && npm test` | 19 passed, 0 failed (3 files) |

Backend coverage: statements 95.83%, branches 83.72%, functions 97.93%, lines 97.23%.

The backend tests run against a fresh in-memory SQLite database per test so they are fast and isolated.
The running application always uses a database file on disk.

## Backend output

```
-----------------------|---------|----------|---------|---------|-------------------
File                   | % Stmts | % Branch | % Funcs | % Lines | Uncovered Line #s 
-----------------------|---------|----------|---------|---------|-------------------
All files              |   95.83 |    83.72 |   97.93 |   97.23 |                   
 src                   |     100 |    83.33 |     100 |     100 |                   
  app.ts               |     100 |      100 |     100 |     100 |                   
  config.ts            |     100 |     92.3 |     100 |     100 | 15                
  errors.ts            |     100 |       60 |     100 |     100 | 27-33             
 src/bootstrap         |   85.71 |       50 |     100 |     100 |                   
  seedAdmin.ts         |   85.71 |       50 |     100 |     100 | 12                
 src/db                |   88.23 |       20 |      75 |   88.23 |                   
  database.ts          |   91.66 |       50 |     100 |   91.66 | 47                
  sqliteErrors.ts      |      50 |        0 |       0 |      50 | 3                 
  transaction.ts       |     100 |      100 |     100 |     100 |                   
 src/domain            |     100 |      100 |     100 |     100 |                   
  event.ts             |     100 |      100 |     100 |     100 |                   
  money.ts             |     100 |      100 |     100 |     100 |                   
 src/middleware        |    93.1 |    91.66 |     100 |    92.3 |                   
  auth.ts              |     100 |      100 |     100 |     100 |                   
  errorHandler.ts      |   83.33 |       75 |     100 |      80 | 19-20             
 src/repositories      |    96.1 |    90.32 |      96 |   97.33 |                   
  bookingRepository.ts |     100 |      100 |     100 |     100 |                   
  eventRepository.ts   |   98.11 |       96 |     100 |     100 | 110               
  userRepository.ts    |   77.77 |       50 |      80 |   77.77 | 38-39             
 src/routes            |     100 |      100 |     100 |     100 |                   
  asyncHandler.ts      |     100 |      100 |     100 |     100 |                   
  authRoutes.ts        |     100 |      100 |     100 |     100 |                   
  bookingRoutes.ts     |     100 |      100 |     100 |     100 |                   
  eventRoutes.ts       |     100 |      100 |     100 |     100 |                   
 src/services          |   93.39 |    84.78 |     100 |   95.74 |                   
  authService.ts       |     100 |      100 |     100 |     100 |                   
  bookingService.ts    |     100 |      100 |     100 |     100 |                   
  eventService.ts      |   84.44 |       65 |     100 |   89.74 | 24-25,44-45       
 src/validation        |   96.87 |    86.66 |     100 |     100 |                   
  schemas.ts           |   96.87 |    86.66 |     100 |     100 | 27,85             
-----------------------|---------|----------|---------|---------|-------------------

=============================== Coverage summary ===============================
Statements   : 95.83% ( 368/384 )
Branches     : 83.72% ( 108/129 )
Functions    : 97.93% ( 95/97 )
Lines        : 97.23% ( 352/362 )
================================================================================
Test Suites: 7 passed, 7 total
Tests:       98 passed, 98 total
Snapshots:   0 total
Time:        31.435 s
Ran all test suites.
```

## Frontend output

```
RUN  v5.1.2 /home/claude/event-ticket-booking/frontend

 ✓ src/components/BookDialog.test.tsx > BookDialog > starts at one ticket and shows the total 53ms
 ✓ src/components/BookDialog.test.tsx > BookDialog > updates the total as tickets change 40ms
 ✓ src/components/BookDialog.test.tsx > BookDialog > cannot go below one or above the seats left 27ms
 ✓ src/components/BookDialog.test.tsx > BookDialog > confirms with the chosen number of tickets 32ms
 ✓ src/components/BookDialog.test.tsx > BookDialog > shows the server error and stays open when booking fails 19ms
 ✓ src/components/BookDialog.test.tsx > BookDialog > closes with the cancel button 11ms
 ✓ src/components/TicketCard.test.tsx > TicketCard > shows the event details 61ms
 ✓ src/components/TicketCard.test.tsx > TicketCard > lets the user book an open event 22ms
 ✓ src/components/TicketCard.test.tsx > TicketCard > disables the button when the event is sold out 4ms
 ✓ src/components/TicketCard.test.tsx > TicketCard > disables the button when the event has already started 3ms
 ✓ src/components/TicketCard.test.tsx > TicketCard > only shows admin controls when admin actions are passed in 9ms
 ✓ src/lib/events.test.ts > eventState > is open when seats are left and the event is in the future 1ms
 ✓ src/lib/events.test.ts > eventState > is sold-out when no seats are left 0ms
 ✓ src/lib/events.test.ts > eventState > is started once the start time is reached 0ms
 ✓ src/lib/events.test.ts > eventState > prefers started over sold-out so the label matches the real reason 0ms
 ✓ src/lib/events.test.ts > formatPrice > shows whole amounts without decimals and keeps cents otherwise 10ms
 ✓ src/lib/events.test.ts > formatPrice > shows free events as Free 0ms
 ✓ src/lib/events.test.ts > splitDateTime > returns day, month, weekday and time pieces for the ticket stub 4ms
 ✓ src/lib/events.test.ts > datetime-local helpers > round-trips an ISO string through the form format 0ms

 Test Files  3 passed (3)
      Tests  19 passed (19)
   Start at  21:50:53
   Duration  1.86s (environment 64%, tests 19%, setup 9%, import 6%, transform 2%, worker 1%)

    Isolate  3 workers spawned · ~417ms startup each (spawn + environment, per file)
             at least ~833ms faster with isolate: false — reuses workers across files instead of one per file
```
