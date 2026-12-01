# Week 08 Lab — Answers

## 1. 401 vs. 403 on the Campus Events API
Sending `POST /events` without a token returns **401 Unauthorized**, whereas sending `POST /events` with a valid student token returns **403 Forbidden**. 401 means the server does not know who you are (unauthenticated), while 403 means you are logged in, but your role or ownership is not permitted to perform that action.

## 2. Password Hashing (Argon2 vs. Unsalted SHA-256)
Because `passwordHash` is a one-way **Argon2** hash with a random salt and high memory/time cost, the attacker cannot reverse it back into `"student-pass"` or easily brute-force it. If we had used **SHA-256 without a salt**, attackers could crack the password almost instantly using precomputed rainbow tables or fast GPU hashing, and users with the same password would share identical hashes.

## 3. Tampering with `"role": "ORGANISER"` in the JWT
It is refused by `payload = await this.jwt.verifyAsync<JwtPayload>(token);` in `JwtAuthGuard` (`api/src/auth/jwt-auth.guard.ts`), which catches the error and throws `UnauthorizedException` (401). Editing the payload breaks the HMAC signature created with `JWT_SECRET`, and the student cannot generate a valid new signature without knowing that secret.

## 4. Why the API Must Check the Role Again
The Vue router guard only runs in the browser to control which pages are shown, not to secure data. A student can bypass the UI and send a direct `POST /events` request using `curl` or `requests.http` with their token, so the API must enforce `JwtAuthGuard` and `RolesGuard` on the server.

## 5. `localStorage` vs. `httpOnly` Cookie Against XSS
Any malicious JavaScript injected via an XSS attack can read `localStorage` and send the stolen JWT to an attacker's server to impersonate the user. An **`httpOnly` cookie** cannot be accessed by JavaScript (`document.cookie`), preventing XSS from reading and stealing the raw token.