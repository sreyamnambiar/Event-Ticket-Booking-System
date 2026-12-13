""" Frontend

Debugging event search results

Prompt
I noticed that when I change the event filters quickly, sometimes the results don't match the filters I just entered. Can you help me figure out what could cause that in the frontend and how
I should fix it without changing how the search works?

AI answer

In 'EventsPage', the search is debounced for 300 ms, which avoids sending a request for every
keystroke. However, the debounce only delays starting requests; it does not cancel a request
that's already in progress. If an earlier request is slower than a later one, its response can
arrive last and overwrite the newer results.

Keep the debounce, but prevent stale requests from updating state. One option is to use an
'AbortController' for each request and abort the previous request when the filters change. Another
is to assign each request an incrementing ID and only apply a response if its ID is still the
latest. The API client would need to accept and pass through an abort signal if using the first
approach. Keep the existing loading and error behavior, and test that an older, slower response
cannot replace results from the latest filters.

Explaining the frontend authentication flow

Prompt

Can you walk me through how the login state is shared across the React app? I want to understand
how the session is saved, how protected pages work, and what happens if the API says the token is
invalid.

AI answer

'AuthProvider' initializes its session from 'loadSession()' and exposes the current user, login,
registration, and logout through 'AuthContext'. Successful login saves the returned session to
local storage and updates React state. Registration creates the account and then logs in.

'RequireLogin' in 'App.tsx' checks the context's 'user': it renders the protected page when a user
is present and redirects to '/login' otherwise. The API client attaches the saved bearer token to
requests. If a response is a '401' with code 'INVALID_TOKEN', the registered unauthorized handler
logs the user out. Because the token is stored in local storage, it is accessible to JavaScript;
using an httpOnly cookie would be a different security design, not just a drop-in UI change.

Backend

The following are examples of prompts that could guide building the backend for this project from
scratch, with answers tailored to its current design.

Starting the backend structure

Prompt

I'm building an event ticket booking app from scratch. Please help me set up the backend in
TypeScript with Express and SQLite. I need a structure that's easy to test and keeps HTTP
handling, business rules, and SQL separate. Start by outlining the main modules and how the app
should be wired together.

AI answer

Separate the backend into routes, services, repositories, domain helpers, middleware, validation,
and database setup. Routes should parse requests and return responses; services should enforce
booking and account rules; repositories should own SQL; domain helpers should contain small,
reusable logic such as money conversion and event-start checks.

In a single app factory, create the repositories, transaction runner, and services, then inject
them into the routes. Pass the database, clock, and JWT settings into that factory rather than
relying on global state. This lets tests create an isolated app with an in-memory SQLite database
and a controllable clock.

Adding accounts and protected routes

Prompt

Next, add registration and login to that backend. Passwords must not be stored in plain text,
login errors shouldn't reveal whether an email exists, and normal registration must never let a
user make themselves an admin. How should the endpoints and auth middleware work?

AI answer

Validate the request bodies at the route boundary, normalize email addresses, and store a bcrypt
hash rather than the submitted password. For login, return the same unauthorized error for an
unknown email and a wrong password. On success, sign a JWT with the user's ID as its subject and
role as a claim, and omit the password hash from the response.

Add authentication middleware that verifies the bearer token and attaches the authenticated
user's ID and role to the request. Add an admin-only guard for event-management routes. Public
registration should assign the 'user' role on the server; create admin accounts through a
separately controlled bootstrap process.

Implementing safe ticket bookings

Prompt

Can you build the booking part from scratch? A signed-in user should be able to reserve multiple
tickets, but two people must not be able to book the same last seat. The total should stay
accurate, and users should be able to cancel only their own booking before the event starts.

AI answer

Put booking and cancellation rules in a service and run each operation through a database
transaction. For booking, check that the event exists and has not started, then decrement
capacity with a guarded update such as 'UPDATE events SET seats_available = seats_available - ?
WHERE id = ? AND seats_available >= ?'. If no row is updated, report insufficient seats and do
not create a booking. Store the price at booking time as integer cents multiplied by the ticket
count.

For cancellation, load the booking inside a transaction, verify its owner, confirmed status, and
that the event has not started, then mark it cancelled and return its tickets to the event.
Reject repeated cancellation. Keep these rules in the service so the routes remain thin and the
behavior can be tested independently through API tests.

Building and testing the API

Prompt

Help me finish the backend API from scratch around the account, event, and booking services.
Please include request validation, consistent error responses, and a test approach that checks
both authorization and booking edge cases.

AI answer

Define Zod schemas for route parameters, query strings, and request bodies, and parse inputs
before calling the services. Keep a centralized error handler that maps known validation,
authorization, not-found, and conflict errors to appropriate HTTP status codes and a consistent
'{ error: { code, message } }' response. Add a not-found handler after the routes.

Use Supertest against an app created with an in-memory SQLite database. Cover registration and
login, unauthenticated access, user-versus-admin permissions, event search validation, booking
attempts that exceed available seats, cancellation by a different user, repeated cancellation,
and booking or cancellation after an event starts. Also test domain helpers such as money
conversion separately. This verifies observable behavior without coupling tests to route
implementation details."""
