# Test report

Generated on 2026-12-13 by running the suites below.

| Suite | Command | Result |
|---|---|---|
| Backend (Jest + Supertest) | `cd backend && npm run test:coverage` | 98 passed, 0 failed (7 suites) |
| Frontend (Vitest + Testing Library) | `cd frontend && npm test` | 21 passed, 0 failed (4 files) |

Backend coverage: statements 92.67%, branches 75.00%, functions 96.96%, lines 94.83%.

The backend tests run against a fresh pg-mem PostgreSQL-compatible database per test so they are fast and isolated.
The running application connects to PostgreSQL using `DATABASE_URL`.

## Backend output

```
Test Suites: 7 passed, 7 total
Tests:       98 passed, 98 total

Coverage summary:
Statements   : 92.67% ( 392/423 )
Branches     : 75.00% ( 123/164 )
Functions    : 96.96% ( 96/99 )
Lines        : 94.83% ( 367/387 )
```

## Frontend output

```
Test Files  4 passed (4)
Tests       21 passed (21)
Duration    2.10s
```