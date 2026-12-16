You are deploying an existing, finished booking website for "Matina Beauty Salon" (Nepal) to Cloudflare. Do not redesign or rewrite the app. Your job is to deploy it, wire up the database and SMS, and verify it works end to end.

## Project structure (already in this folder)

```
public/index.html      Booking page (static frontend, calls /api/* on same origin)
public/*.png           Logo + favicons
backend/worker.js      Cloudflare Worker API
backend/schema.sql     D1 database schema (tables: bookings, customers)
wrangler.toml          Wrangler config (Worker + static assets + D1 binding + vars)
README.md              Human notes
```

API routes in `backend/worker.js`:
- `GET  /api/slots?date=YYYY-MM-DD` -> `{ taken: ["11:00", ...] }`
- `GET  /api/customer?phone=98XXXXXXXX` -> returning-customer lookup `{ found, name, points, lastService }`
- `POST /api/book` body `{ phone, name, service, date, time }` -> saves booking, adds reward points, sends SMS
- `GET  /api/bookings?key=ADMIN_KEY` -> admin list (JSON)

SMS: `sendSms()` in `backend/worker.js` uses Sparrow SMS (Nepal), `POST https://api.sparrowsms.com/v2/sms/` with JSON `{ token, from, to, text }`. When `SMS_MODE` is anything other than `"live"`, it only logs the SMS and returns the text in the API response (`testSms`), so nothing is sent.

## Rules

- Use the Cloudflare free plan only (Workers + D1 + static assets are free). Do not enable any paid product or add a payment method. If something needs payment, stop and tell me.
- Never put secrets (SMS token, admin key, API tokens) in any file or in git. Use `wrangler secret put` only.
- Do not create accounts or sign up for services on my behalf. If you need a login or a token, stop and ask me.
- Ask me before anything that sends a real SMS to a real phone number.
- If a step fails, show me the exact error and fix it; do not skip verification.

## Steps

1. **Check tools.** Confirm `node -v` (>= 18) works. Use `npx wrangler@latest` for all wrangler commands.

2. **Log in to Cloudflare.** Run `npx wrangler login` (a browser window opens; I will approve it). Then `npx wrangler whoami` and show me the account name so I can confirm it is the right account.

3. **Create the database.**
   - `npx wrangler d1 create matina-booking`
   - Copy the returned `database_id` into `wrangler.toml`, replacing `REPLACE_WITH_CLIENT_D1_ID`.
   - `npx wrangler d1 execute matina-booking --remote --file=backend/schema.sql`
   - Verify: `npx wrangler d1 execute matina-booking --remote --command "SELECT name FROM sqlite_master WHERE type='table'"` must list `bookings` and `customers`.

4. **Set the admin key.** Generate a random 24+ character string, run `npx wrangler secret put ADMIN_KEY` with it, and tell me the value once so I can save it.

5. **First deploy in test mode.** Keep `SMS_MODE = "test"` in `wrangler.toml`. Run `npx wrangler deploy`. Note the `*.workers.dev` URL.

6. **Verify in test mode** (use curl against the deployed URL):
   - `GET /` returns 200 and HTML containing "Matina".
   - `GET /api/slots?date=<tomorrow>` returns JSON with `taken`.
   - `POST /api/book` with `{"phone":"9800000000","name":"Deploy Test","service":"Nails","date":"<tomorrow>","time":"12:00"}` returns an `id`, `pointsEarned: 50` and a `testSms` text.
   - Repeat the same POST: it must return HTTP 409 (slot already taken).
   - `GET /api/customer?phone=9800000000` returns `found: true`, name "Deploy Test".
   - `GET /api/bookings?key=<ADMIN_KEY>` lists the test booking; without the key it returns 401.
   - Then delete the test data: `npx wrangler d1 execute matina-booking --remote --command "DELETE FROM bookings WHERE phone='9800000000'; DELETE FROM customers WHERE phone='9800000000';"`

7. **Connect SMS (Sparrow SMS, Nepal).**
   - Ask me for the Sparrow SMS token and the approved sender ID (identity). If I don't have them yet, stop here, leave the site in test mode, and give me the step 8 report. I will get them from https://sparrowsms.com.
   - With the token: `npx wrangler secret put SMS_TOKEN`. Set `SMS_FROM` in `wrangler.toml` `[vars]` to my sender ID.
   - Change `SMS_MODE` to `"live"` in `wrangler.toml` and run `npx wrangler deploy` again.
   - Ask me for MY phone number, then make one real booking to it and confirm with me that the SMS arrived. Run `npx wrangler tail` while doing this so any SMS error is visible. Delete that test booking afterwards as in step 6.
   - If I choose a different Nepal SMS provider (e.g. Aakash SMS), only change the body of `sendSms()` in `backend/worker.js` to that provider's documented API, keeping the same function signature and the `SMS_MODE` test branch.

8. **Optional: GitHub.** Only if I ask: create a `.gitignore` (node_modules, .wrangler, .dev.vars, .DS_Store), init git, commit, and push to the repository I give you. Confirm no secrets are in the commit.

9. **Report back** with: the live URL, the D1 database name/id, whether SMS is live or test, the admin URL format (`/api/bookings?key=...`, without printing the key again), and anything that still needs my action.
