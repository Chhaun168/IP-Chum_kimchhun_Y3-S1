# Week 11 — Explain it

1. **Why do `findMany` and `count` run in one transaction? What could go wrong if they did not?**
   Running both queries in a single Prisma transaction ensures they see the same snapshot of the database. If they ran separately, another user could create or delete an event between the two queries. That would cause the returned `items` and `total` to disagree (for example, showing `total: 6` while returning a page that reflects 7 events, or showing an extra empty page).

2. **A client sends `sort=passwordHash`. What would happen without the `@IsIn` check?**
   Without `@IsIn`, the raw `sort` string would be passed straight into Prisma's `orderBy` clause. Since `Event` has no `passwordHash` column, Prisma would throw a runtime validation error and the API would fail with a `500 Internal Server Error` instead of a clean `400 Bad Request`. Worse, on a table that *did* have sensitive fields, allowing arbitrary sorting could let a client infer hidden column values by observing row order.

3. **Name three ways to tell a file's type: the file name, the `Content-Type` header, the first bytes. Which can the client fake, and which does our API trust?**
   A client can easily fake both the **file name** (e.g., renaming `notes.txt` to `photo.png`) and the **`Content-Type` header** (setting it to `image/png` manually in a request). Our API trusts the **first bytes** (magic bytes) of the actual file content, checked server-side by `ParseFilePipeBuilder` (`fileType` validator), because they reflect the real binary format rather than client-supplied metadata.

4. **Why does the request logger not log request bodies or the `Authorization` header?**
   Request bodies can contain sensitive user data such as passwords during login or personal information, and the `Authorization` header contains the bearer JWT token. Logging either would write credentials and session tokens in plain text to log files, where anyone with log access could read them and impersonate users. Omitting them follows the principle of keeping secrets out of logs while still recording useful debugging details like method, path, status, and duration.

5. **The search box waits 300 ms before it asks the server, and the store ignores out-of-date answers. Describe the bug each one prevents.**
   Waiting 300 ms (**debouncing**) prevents sending a separate HTTP request for every single keystroke while the user is still typing, which avoids unnecessary server load and flickering UI updates. Ignoring out-of-date answers (tracking `latest` in `events.ts`) prevents a **race condition** where an older, slower response (e.g., for `"la"`) arrives *after* a newer response (e.g., for `"lab"`) and overwrites the screen with stale results.