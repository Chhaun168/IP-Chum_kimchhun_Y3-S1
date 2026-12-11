# Week 10 — Explain It

1. **The unit tests pass with a fake `PrismaService`. Name two bugs they can never find, and the kind of test that finds them.**
A fake or mocked `PrismaService` cannot catch missing or wrong database constraints (such as forgetting `@@unique([eventId, userId])` or a broken migration) because a mock does not enforce SQL schema rules. It also misses real query, type, or transaction rollback issues that only surface against an actual database engine. End-to-end or integration tests running against a real PostgreSQL database are needed to catch these bugs.

2. **Why do the e2e tests use their own database, reset before every test, and run one file at a time?**
Using a separate test database keeps test runs from corrupting or wiping development data and lets migrations apply cleanly to a dedicated test database. Resetting data before each test ensures every test starts from a known, isolated state without leftover records or counters from earlier tests. Running one test file at a time avoids shared server, rate-limit, or database contention across suites.

3. **A double click sends two bookings at the same moment. Why does "find a booking first, then create one" not stop it, when the unique constraint does?**
With a "find first, then create" flow, two simultaneous requests from a double click can both check for an existing booking, both see none, and both proceed to create a booking. A database unique constraint (`@@unique([eventId, userId])`) enforces uniqueness atomically inside PostgreSQL so concurrent conflicting inserts cannot both succeed. The second request hits the unique violation (`P2002`) and can be rejected cleanly with `409 Conflict`.

4. **Coverage is 100% for a service. Does that mean the service has no bugs? Give an example.**
100% coverage only means every covered line or branch ran during tests, not that all logic, edge cases, or assertions are bug-free. For example, a booking service could hit 100% line coverage while still containing a boundary bug on seat counts or throwing the wrong error type on an edge case. High coverage is helpful, but meaningful assertions and edge-case tests are what actually catch bugs.

5. **In Part B you checked what the app sent to the API and what the user sees, not the component's variables. Why is that better?**
Checking what the user sees and what gets sent to the API tests real user workflows and network contracts instead of internal component state. Internal variables and helper methods may change during refactoring even when the component still works properly for users. Focusing on rendered output and API calls avoids brittle tests and verifies that user actions produce the right UI and backend requests.