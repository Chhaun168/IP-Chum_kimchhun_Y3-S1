# Week 9 — Explain It Answers

## 1. Prisma `contains` vs. Hand-Written Query
Prisma's `contains` builds a parameterized query where the user's search string is passed as a bound parameter instead of being interpolated directly into the SQL command text. With a hand-written query that concatenates user input into SQL, an attacker payload like `' OR '1'='1` can alter the SQL logic or syntax. In contrast, the database receives a fixed SQL statement template and a separate parameter value for `contains`, so the input is always treated as literal data rather than executable SQL.

## 2. `ValidationPipe` (`whitelist: true`) and `role`
`whitelist: true` only removes properties that are not defined/decorated on the DTO class, and it strips them silently rather than rejecting the request on its own. Because `role` was declared on `RegisterDto`, `ValidationPipe` considered it a valid DTO property and allowed it through. Removing `role` from `RegisterDto` and hardcoding/defaulting the role to `STUDENT` prevented clients from submitting `role` during registration.

## 3. `Authorization` Header vs. Cookie for CSRF
Browsers automatically include cookies on cross-origin requests, whereas `Authorization: Bearer <token>` headers must be attached explicitly by JavaScript running on the trusted frontend origin. Because another site cannot read your auth token across origins or force browsers to attach a custom `Authorization` header to cross-site requests, bearer headers are not vulnerable to classic CSRF. If the token were moved to a cookie, you would need `HttpOnly`, `Secure`, and `SameSite` (`Lax` or `Strict`) attributes along with CSRF protection such as anti-CSRF tokens.

## 4. What CORS Gets `200`, Protects, and Does Not Protect
CORS is enforced by the browser rather than blocking the HTTP request on the server, so an unauthorized origin can still receive a `200 OK` response from the API. CORS protects users in browsers by preventing malicious cross-origin scripts from reading sensitive responses unless `Access-Control-Allow-Origin` permits that origin. However, CORS does not stop non-browser clients (such as `curl` or backend scripts), does not replace authentication/authorization, and does not by itself prevent cross-site requests if credentials/cookies are used without CSRF defenses.

## 5. Rate Limiting Behind Nginx (`127.0.0.1`)
When Nginx proxies traffic to NestJS on the same host, the direct socket connection appears to come from `127.0.0.1`, causing an IP-based rate limiter to count every user's requests under one shared IP. As a result, a single user or a few failed logins can exhaust the rate limit for all other users. To fix this, configure Nginx to send the client IP header (such as `X-Forwarded-For` or `X-Real-IP`) and enable proxy trust in NestJS/Express (`trust proxy`) so rate limiting tracks the real client IP.