// Matina Beauty Salon — booking API (Cloudflare Worker + D1)
// Routes:  GET /api/slots?date=YYYY-MM-DD   POST /api/book   GET /api/bookings (admin, ?key=ADMIN_KEY)
// Static frontend in ../public is served via [assets] in wrangler.toml.

const POINTS = { "Nails": 50, "Lash": 50, "Pedicure": 40, "Manicure": 40, "All Combo": 150 };
const OPEN = "10:00", CLOSE = "19:50"; // bookable times (any minute, incl. custom times)

const json = (data, status = 200) => new Response(JSON.stringify(data), {
  status,
  headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*",
             "Access-Control-Allow-Headers": "Content-Type" },
});

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (req.method === "OPTIONS") return json({});

    if (url.pathname === "/api/slots" && req.method === "GET") {
      const date = url.searchParams.get("date");
      const { results } = await env.DB.prepare(
        "SELECT time FROM bookings WHERE date = ? AND status = 'confirmed'").bind(date).all();
      return json({ taken: results.map(r => r.time) });
    }

    // Returning-customer lookup by phone: fills name + shows points and last service.
    if (url.pathname === "/api/customer" && req.method === "GET") {
      const phone = String(url.searchParams.get("phone") || "").replace(/\D/g, "");
      if (!/^9[78]\d{8}$/.test(phone)) return json({ found: false });
      const c = await env.DB.prepare("SELECT name, points FROM customers WHERE phone=?").bind(phone).first();
      if (!c) return json({ found: false });
      const last = await env.DB.prepare(
        "SELECT service FROM bookings WHERE phone=? ORDER BY created_at DESC LIMIT 1").bind(phone).first();
      return json({ found: true, name: c.name, points: c.points, lastService: last?.service || null });
    }

    if (url.pathname === "/api/book" && req.method === "POST") {
      let b; try { b = await req.json(); } catch { return json({ error: "Invalid request" }, 400); }
      const phone = String(b.phone || "").replace(/\D/g, "");
      const name = String(b.name || "").trim().slice(0, 80);
      const { date, time } = b;
      const list = [...new Set((Array.isArray(b.service) ? b.service : String(b.service || "").split(","))
        .map(x => String(x).trim()).filter(Boolean))];
      if (list.includes("All Combo") && list.length > 1) return json({ error: "All Combo already includes every service" }, 400);
      const service = list.join(", ");
      if (!/^9[78]\d{8}$/.test(phone)) return json({ error: "Invalid phone number" }, 400);
      if (!name) return json({ error: "Name is required" }, 400);
      if (!list.length || !list.every(x => POINTS[x])) return json({ error: "Please choose a service." }, 400);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date || "")) return json({ error: "Invalid date" }, 400);
      if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(time || "") || time < OPEN || time > CLOSE)
        return json({ error: "Please choose a time between 10:00 and 19:50." }, 400);

      const clash = await env.DB.prepare(
        "SELECT 1 FROM bookings WHERE date=? AND time=? AND status='confirmed'").bind(date, time).first();
      if (clash) return json({ error: "Sorry, that time was just booked. Please pick another." }, 409);

      const id = "MT" + Date.now().toString(36).toUpperCase().slice(-6);
      const earned = list.reduce((t, x) => t + POINTS[x], 0);
      await env.DB.batch([
        env.DB.prepare("INSERT INTO bookings (id,phone,name,service,date,time,points,status,created_at) VALUES (?,?,?,?,?,?,?, 'confirmed', datetime('now'))")
          .bind(id, phone, name, service, date, time, earned),
        env.DB.prepare("INSERT INTO customers (phone,name,points) VALUES (?,?,?) ON CONFLICT(phone) DO UPDATE SET name=excluded.name, points=points+excluded.points")
          .bind(phone, name, earned),
      ]);
      const { points: total } = await env.DB.prepare("SELECT points FROM customers WHERE phone=?").bind(phone).first();

      const msg = `Dear ${name}, your ${service} booking at Matina Beauty Salon is confirmed for ${date} at ${time}. ID: ${id}. You earned ${earned} reward points (Total: ${total}). Thank you!`;
      const sms = await sendSms(env, phone, msg);
      return json({ id, pointsEarned: earned, totalPoints: total, sms: sms.ok,
                    ...(env.SMS_MODE !== "live" ? { testSms: msg } : {}) });
    }

    if (url.pathname === "/api/bookings" && req.method === "GET") {
      if (!env.ADMIN_KEY || url.searchParams.get("key") !== env.ADMIN_KEY) return json({ error: "Unauthorized" }, 401);
      const { results } = await env.DB.prepare("SELECT * FROM bookings ORDER BY date DESC, time DESC LIMIT 500").all();
      return json(results);
    }

    if (url.pathname.startsWith("/api/")) return json({ error: "Not found" }, 404);
    return env.ASSETS ? env.ASSETS.fetch(req) : new Response("Not found", { status: 404 });
  },
};

// SMS provider: Sparrow SMS (Nepal). SMS_MODE=test only logs; set SMS_MODE=live + secrets to send.
async function sendSms(env, phone, text) {
  if (env.SMS_MODE !== "live") { console.log(`[TEST SMS] to ${phone}: ${text}`); return { ok: true, test: true }; }
  try {
    const r = await fetch("https://api.sparrowsms.com/v2/sms/", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token: env.SMS_TOKEN, from: env.SMS_FROM, to: phone, text }),
    });
    if (!r.ok) console.log("SMS failed", r.status, await r.text());
    return { ok: r.ok };
  } catch (e) { console.log("SMS error", e); return { ok: false }; }
}
