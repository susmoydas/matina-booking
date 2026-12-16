# Matina Beauty Salon — Booking System

```
public/index.html   বুকিং পেজ (pink, minimal)
public/logo.png     লোগো
backend/worker.js   API (Cloudflare Worker)
backend/schema.sql  ডাটাবেস (D1)
wrangler.toml       কনফিগ
```

## লোকালি টেস্ট (Cloudflare অ্যাকাউন্ট লাগবে না)
```bash
npx wrangler d1 execute matina-booking --local --file=backend/schema.sql
npx wrangler dev
```
http://localhost:8787 খুলুন। `SMS_MODE = "test"` থাকায় আসল SMS যাবে না — মেসেজটা পেজে ও টার্মিনালে দেখাবে।

## ক্লায়েন্টের Cloudflare-এ ডিপ্লয়
1. `npx wrangler login` (ক্লায়েন্টের অ্যাকাউন্টে)
2. `npx wrangler d1 create matina-booking` → আসা `database_id` টা `wrangler.toml`-এ বসান
3. `npx wrangler d1 execute matina-booking --remote --file=backend/schema.sql`
4. `npx wrangler secret put SMS_TOKEN` (Sparrow SMS টোকেন), `npx wrangler secret put ADMIN_KEY`
5. `wrangler.toml`-এ `SMS_MODE = "live"` করুন, তারপর `npx wrangler deploy`

## API
- `POST /api/book` — `{phone,name,service,date,time}` → বুকিং + পয়েন্ট + SMS
- `GET /api/slots?date=YYYY-MM-DD` — বুক হওয়া টাইম
- `GET /api/bookings?key=ADMIN_KEY` — সব বুকিং

রিওয়ার্ড পয়েন্ট: Nails 50, Lash 50, Pedicure 40, Manicure 40, All Combo 150 (`worker.js`-এর উপরে বদলানো যায়)।
অন্য SMS প্রোভাইডার (Aakash SMS ইত্যাদি) লাগলে শুধু `sendSms()` ফাংশন বদলাতে হবে।
