# Week 12 — Explain it

1. **Polling, Server-Sent Events, and WebSockets:**
   Polling sends repeated HTTP requests on a timer, which wastes bandwidth and adds delay between checks. Server-Sent Events (SSE) keep one HTTP connection open for one-way server-to-browser updates with automatic reconnection built in, while WebSockets open a full two-way connection that needs more setup. Without `socket.io`, I would pick **Server-Sent Events** because the seat count only needs to flow from the server to the browser and SSE works natively with standard HTTP and the browser's `EventSource` API.

2. **HTTP for changes, sockets only for announcements:**
   Keeping writes on HTTP lets the API reuse its existing validation, authentication guards, rate limiting, status codes (`409`, `404`, `403`), and Prisma transaction handling without duplicating that logic on the socket. It also makes the app resilient: if the socket disconnects or fails, bookings still succeed over HTTP and clients never get notified about changes that rolled back.

3. **Forged token connecting as anonymous:**
   A forged token fails JWT verification, so `handleConnection` does not join the socket to any `user:<id>` room and leaves it anonymous. It still receives public `'seats'` broadcasts sent via `this.server.emit('seats', ...)`, since anyone viewing the events page can see seat counts. It can never receive private `'notification'` messages because those are emitted only to a specific authenticated user's room (`this.server.to('user:<id>')`).

4. **Two servers behind a load balancer:**
   Socket.IO keeps rooms and connections in each server's own memory by default, so when server 1 handles Dara's booking and emits `'seats'` or `'notification'`, only clients connected to server 1 receive it—Sokha on server 2 misses the update. The usual fix is to share events across all API instances using a pub/sub adapter (such as the Socket.IO Redis adapter) so every server forwards the broadcast and room message to its own connected clients.

5. **Missed 11:00 reminder job after a 10:59 restart:**
   Because `sendReminders` only checks events starting between `now + 23h` and `now + 24h`, any event that fell in the 11:00 window is missed permanently—when the job runs again at 12:00, those events are now less than 23 hours away and are skipped. A persistent job queue (or storing a `reminderSentAt` timestamp in PostgreSQL) fixes this by saving scheduled/pending reminder jobs outside memory so that once the server comes back up, it processes any overdue reminders without sending duplicates.