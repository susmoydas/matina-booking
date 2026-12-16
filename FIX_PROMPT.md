The Matina booking site in this folder has been updated (custom time option, "Nail & Spa" subtitle, month font, clearer errors, and a fix for the "The string did not match the expected pattern" error). Deploy the update and connect the frontend to the backend. Do not redesign or rewrite the app.

## Why the error happened

The `public/` folder was deployed to Vercel on its own. Vercel only serves static files, so `/api/book` returned an HTML 404 page instead of JSON, and Safari showed "The string did not match the expected pattern". The backend (`backend/worker.js`) must run on Cloudflare Workers, and the page must know its URL.

## What changed in the code

- `public/config.js` (new): `window.MATINA_API = ""`. Empty means the API is on the same site. When the page is hosted on Vercel, it must be the Cloudflare Worker URL.
- `public/index.html`: loads `config.js`; all API calls go through an `api()` helper that shows a readable message when the server is missing. Adds a "Custom time" button with a time field (10:00–19:50, 5-minute steps).
- `backend/worker.js`: accepts any `HH:MM` time between 10:00 and 19:50 (not only the hourly slots). CORS is already open (`Access-Control-Allow-Origin: *`).

## Rules

- Cloudflare free plan only. Never put secrets in files or git (use `npx wrangler secret put`).
- Don't create accounts or sign up for anything; ask me for logins or tokens.
- Ask me before sending a real SMS.

## Steps

1. **Cloudflare backend.** If `wrangler.toml` still has `database_id = "REPLACE_WITH_CLIENT_D1_ID"`, do steps 2–4 of `DEPLOY_PROMPT.md` first (login, create D1, run `backend/schema.sql` with `--remote`, set `ADMIN_KEY`). Then run `npx wrangler deploy` and note the `https://matina-booking.<account>.workers.dev` URL.

2. **Check the backend directly:**
   `curl -s "https://<worker-url>/api/slots?date=<tomorrow>"` must return JSON like `{"taken":[]}`.

3. **Pick ONE hosting setup and tell me which you used:**
   - **A (recommended, simplest):** Use only Cloudflare. The Worker already serves `public/` as the website, so leave `public/config.js` as `""`. Give me the `workers.dev` URL as the live site. Vercel is no longer needed.
   - **B (keep Vercel):** Set `window.MATINA_API = "https://<worker-url>"` in `public/config.js` (no trailing slash), then redeploy Vercel from the `public/` folder (`npx vercel --prod` inside `public/`).

4. **Verify the live site** (the URL from step 3):
   - Page loads; date strip and time buttons show; "Custom time" opens a time field.
   - Book with phone `9800000000`, name "Deploy Test", service Nails, tomorrow, custom time `10:20` → success screen with booking ID and points.
   - Book the same date/time again → the error "Sorry, that time was just booked" (not "string did not match").
   - Delete the test data:
     `npx wrangler d1 execute matina-booking --remote --command "DELETE FROM bookings WHERE phone='9800000000'; DELETE FROM customers WHERE phone='9800000000';"`

5. **Commit and push** to https://github.com/susmoydas/matina-booking with the message "Custom time, Nail & Spa subtitle, API config, fix non-JSON error". Make sure `.wrangler/`, `.vercel/`, `node_modules/` and `matina-booking.zip` are in `.gitignore` and not committed; confirm no secrets are in the commit.

6. **Report back:** live URL, which setup (A or B), and anything I still need to do (e.g. Sparrow SMS token for live SMS — see step 7 of `DEPLOY_PROMPT.md`).
