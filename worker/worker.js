// Fuel & Train reminder server: a Cloudflare Worker.
// The app sends its push address and a short daily summary (counts only: entries logged, kcal, protein,
// planned vs done workouts). Every hour the Worker checks whether it's reminder time in the user's
// time zone and sends a Web Push notification. No food names or notes are stored here.
// It also relays Claude requests and turns voice notes into text, but only for devices marked
// "owner" in KV (the user's own phone), so the public app can't spend the user's credit.
// Secrets (never in this file): VAPID_PRIVATE (JWK), ANTHROPIC_API_KEY. Plain vars: VAPID_PUBLIC.
// Bindings: KV, AI (Workers AI, for speech to text).

const ORIGIN = "https://mjb1824.github.io";
const APP = "https://mjb1824.github.io/fuel-and-train/";
const NAMES = { A: "Workout A", B: "Workout B", C: "Abs", incline: "Incline walk", yoga: "Yoga", padel: "Padel", walk: "Walk" };

const cors = { "access-control-allow-origin": ORIGIN, "access-control-allow-headers": "content-type, x-device, x-secret, anthropic-version", "access-control-allow-methods": "POST, OPTIONS" };
const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { "content-type": "application/json", ...cors } });

export default {
  async fetch(req, env) {
    if (req.method === "OPTIONS") return new Response(null, { headers: cors });
    const url = new URL(req.url);
    if (req.method === "GET" && url.pathname === "/steps") return steps(url, env);
    if (req.method !== "POST") return json({ ok: true, service: "fuel-train-push" });
    if (["/ai-status", "/claude", "/transcribe"].includes(url.pathname)) return ai(req, env, url.pathname);
    let b;
    try { b = await req.json(); } catch (e) { return json({ error: "bad json" }, 400); }
    const id = String(b.device || "");
    if (!/^[a-z0-9]{16,40}$/.test(id) || String(b.secret || "").length < 24) return json({ error: "bad device" }, 400);
    const key = "dev:" + id;
    const cur = await env.KV.get(key, "json");
    if (cur && cur.secret !== b.secret) return json({ error: "auth" }, 403);

    if (url.pathname === "/subscribe") {
      const s = b.subscription;
      if (!s || !/^https:\/\//.test(s.endpoint || "") || !s.keys || !s.keys.p256dh || !s.keys.auth) return json({ error: "bad subscription" }, 400);
      const rec = { ...(cur || {}), secret: b.secret, sub: s, tz: b.tz || "Asia/Jerusalem", prefs: b.prefs || {}, created: (cur && cur.created) || Date.now() };
      await env.KV.put(key, JSON.stringify(rec));
      return json({ ok: true });
    }
    if (!cur) return json({ error: "not subscribed" }, 404);
    if (url.pathname === "/status") {
      cur.status = b.status; cur.seen = Date.now();
      if (b.prefs) cur.prefs = b.prefs;
      if (b.tz) cur.tz = b.tz;
      await env.KV.put(key, JSON.stringify(cur));
      return json({ ok: true });
    }
    if (url.pathname === "/test") {
      const L = local(new Date(), cur.tz);
      const m = b.kind === "morning" ? morningMsg(cur, L, true) : b.kind === "evening" ? eveningMsg(cur, L, true) :
        { title: "Fuel & Train reminders are on", body: "I'll check in at your reminder times if something's missing.", tag: "test", url: APP };
      const r = await sendPush(env, cur.sub, m);
      return json({ ok: r.ok, status: r.status, sent: m });
    }
    // Apple Health steps: the app gets a private link for its iPhone Shortcut, then reads what arrived.
    if (url.pathname === "/steps-key") {
      if (!cur.stepsKey) {
        cur.stepsKey = [...crypto.getRandomValues(new Uint8Array(16))].map(x => x.toString(16).padStart(2, "0")).join("");
        await env.KV.put("stepkey:" + cur.stepsKey, id);
        await env.KV.put(key, JSON.stringify(cur));
      }
      return json({ ok: true, key: cur.stepsKey });
    }
    if (url.pathname === "/steps-get") {
      const s = (await env.KV.get("steps:" + id, "json")) || {};
      return json({ ok: true, steps: s.days || {}, at: s.at || null });
    }
    if (url.pathname === "/unsubscribe") {
      // The owner's record also unlocks Claude and voice, so keep it and just drop the push address.
      if (cur.owner) { delete cur.sub; await env.KV.put(key, JSON.stringify(cur)); } else await env.KV.delete(key);
      return json({ ok: true });
    }
    return json({ error: "not found" }, 404);
  },
  async scheduled(event, env, ctx) { ctx.waitUntil(run(env, new Date(event.scheduledTime))); },
};

// Claude relay and speech to text. Auth comes in headers so large bodies (photos, audio) pass
// through without being parsed here.
async function ai(req, env, path) {
  const id = req.headers.get("x-device") || "", secret = req.headers.get("x-secret") || "";
  if (!/^[a-z0-9]{16,40}$/.test(id) || secret.length < 24) return json({ error: "bad device" }, 400);
  const cur = await env.KV.get("dev:" + id, "json");
  if (!cur || cur.secret !== secret) return json({ error: "auth" }, 403);
  if (!cur.owner) return json({ error: "not owner" }, 403);
  // Accept the secret under any capitalisation (e.g. "Anthropic_API_Key" typed in the dashboard).
  const KEY = env.ANTHROPIC_API_KEY || (Object.entries(env).find(([k, v]) => /^anthropic[_-]?api[_-]?key$/i.test(k) && typeof v === "string") || [])[1];
  if (path === "/ai-status") return json({ ok: true, claude: !!KEY, voice: !!env.AI });
  if (path === "/claude") {
    if (!KEY) return json({ error: "nokey" }, 503);
    const r = await fetch("https://api.anthropic.com/v1/messages", { method: "POST", body: req.body,
      headers: { "content-type": "application/json", "x-api-key": KEY, "anthropic-version": req.headers.get("anthropic-version") || "2026-10-21" } });
    return new Response(r.body, { status: r.status, headers: { "content-type": "application/json", ...cors } });
  }
  // /transcribe: body is base64 WAV (16 kHz mono) as plain text
  if (!env.AI) return json({ error: "novoice" }, 503);
  const audio = await req.text();
  if (audio.length < 100 || audio.length > 8e6) return json({ error: "bad audio" }, 400);
  try {
    const out = await env.AI.run("@cf/openai/whisper-large-v3-turbo", { audio, task: "transcribe", vad_filter: true, initial_prompt: "Food log. Shakshuka, hummus, tahini, cottage cheese, pita, labneh, schnitzel, Mounjaro, padel." });
    return json({ ok: true, text: String((out && out.text) || "").trim() });
  } catch (e) { return json({ error: "voice failed", detail: String(e && e.message || e).slice(0, 200) }, 502); }
}

// GET /steps?k=<private key>&n=<step count>[&d=YYYY-MM-DD], called by an iPhone Shortcut.
// Kept in its own KV entry so it never races with the app's /status updates.
async function steps(url, env) {
  const text = (s, status = 200) => new Response(s, { status, headers: { "content-type": "text/plain; charset=utf-8" } });
  const k = url.searchParams.get("k") || "";
  if (!/^[0-9a-f]{32}$/.test(k)) return text("Bad link", 400);
  const id = await env.KV.get("stepkey:" + k);
  const cur = id && await env.KV.get("dev:" + id, "json");
  if (!cur || cur.stepsKey !== k) return text("Unknown link: make a new one in the app", 403);
  const raw = String(url.searchParams.get("n") || "").replace(/[\s,\u00a0\u202f']/g, "");
  const n = Math.round(parseFloat(raw));
  if (!(n >= 0 && n < 200000)) return text("No step count in the link (add the Statistics variable after n=)", 400);
  const today = local(new Date(), cur.tz).date, d = url.searchParams.get("d");
  const date = d && /^\d{4}-\d{2}-\d{2}$/.test(d) && d <= today && d >= addD(today, -3) ? d : today;
  const s = (await env.KV.get("steps:" + id, "json")) || { days: {} };
  s.days[date] = n; s.at = Date.now();
  for (const x of Object.keys(s.days).sort().slice(0, -21)) delete s.days[x];
  await env.KV.put("steps:" + id, JSON.stringify(s));
  return text(`Saved ${n} steps for ${date}`);
}

export async function run(env, now) {
  const list = await env.KV.list({ prefix: "dev:" });
  for (const k of list.keys) {
    const d = await env.KV.get(k.name, "json");
    if (!d || !d.sub) continue;
    const L = local(now, d.tz);
    const P = { morning: 9, evening: 21, ...d.prefs };
    const out = [];
    if (P.morning !== false && L.hour === +P.morning) {
      out.push(["m", morningMsg(d, L)]);
      if (P.mj !== false) out.push(["j", mjMsg(d, L)]);
    } else if (P.evening !== false && L.hour === +P.evening) out.push(["e", eveningMsg(d, L)]);
    for (const [slot, msg] of out) {
      if (!msg) continue;
      const sk = "sent:" + k.name.slice(4) + ":" + L.date + ":" + slot;
      if (await env.KV.get(sk)) continue;
      const r = await sendPush(env, d.sub, msg);
      await env.KV.put(sk, String(r.status), { expirationTtl: 172800 });
      if (r.status === 404 || r.status === 410) { d.sub = null; await env.KV.put(k.name, JSON.stringify(d)); break; }
    }
  }
}

/* ---------- what to say ---------- */
export function local(now, tz) {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-CA", { timeZone: tz || "Asia/Jerusalem", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", hourCycle: "h23" }).formatToParts(now).map(x => [x.type, x.value]));
  return { date: `${p.year}-${p.month}-${p.day}`, hour: +p.hour };
}
const prevDay = s => { const d = new Date(s + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() - 1); return d.toISOString().slice(0, 10); };
const weekday = s => new Date(s + "T12:00:00Z").toLocaleDateString("en-GB", { weekday: "long", timeZone: "UTC" });
const missedWorkouts = s => (s.planned || []).filter(k => k !== "walk" && !(s.done || []).includes(k));
const fmt = n => Math.round(n).toLocaleString("en-US");
const addD = (s, n) => { const d = new Date(s + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
// Injection due today and not logged yet (only on the day itself).
const mjPending = (d, L) => { const due = d.status && d.status.mjDue, s = d.status && d.status.days && d.status.days[L.date];
  return !!due && L.date === due && !(s && s.mj) ? due : null; };
export function mjMsg(d, L) {
  const due = mjPending(d, L); if (!due) return null;
  return { title: due === L.date ? "Mounjaro day" : "Mounjaro injection overdue", body: due === L.date ? "Your weekly injection is due today. Log it in the app once it's done." : "Your injection was due " + weekday(due) + ". If you've taken it, log it so your week lines up.", tag: "mj", url: APP };
}

export function morningMsg(d, L, force) {
  const y = prevDay(L.date), s = d.status && d.status.days && d.status.days[y];
  const url = APP + "?d=" + y;
  if (!s) {
    const last = d.seen ? new Date(d.seen) : null;
    const since = last ? " since " + last.toLocaleDateString("en-GB", { weekday: "long", timeZone: d.tz || "Asia/Jerusalem" }) : "";
    return { title: "Nothing logged yesterday", body: `I haven't seen any logs${since}. A 1-minute catch-up keeps your trends accurate: tap + and tell Claude what you ate.`, tag: "morning", url };
  }
  const miss = [];
  if (!s.n) miss.push("no food logged");
  else if (s.target && s.kcal < s.target * 0.6 && !s.c) miss.push(`only ${fmt(s.kcal)} kcal logged (${(s.meals || []).join(", ") || "few meals"})`);
  const mw = missedWorkouts(s);
  if (mw.length) miss.push(mw.map(k => NAMES[k] || k).join(" and ") + " not logged");
  if (miss.length) {
    const t = miss.join(" · ");
    return { title: "Yesterday: " + (miss.length > 1 ? "a couple of gaps" : "one gap"), body: t[0].toUpperCase() + t.slice(1) + ". Did you skip it, or just not log it? Tap to fill in " + weekday(y) + ".", tag: "morning", url };
  }
  const PT = s.pT || 170, pOk = s.p >= PT;
  const done = (s.done || []).filter(k => k !== "walk").map(k => NAMES[k] || k);
  const body = `${fmt(s.kcal)} kcal of ${fmt(s.target || 0)} · ${Math.round(s.p)} g protein${pOk ? " ✓" : ` (${PT - Math.round(s.p)} g short)`}${done.length ? " · " + done.join(", ") + " done ✓" : ""}.`;
  if (d.prefs && d.prefs.summary === false && !force) return null;
  return { title: pOk ? "Yesterday's all logged. Nice." : "Yesterday's logged", body, tag: "morning", url };
}

export function eveningMsg(d, L, force) {
  const s = d.status && d.status.days && d.status.days[L.date];
  const url = APP + "?d=" + L.date;
  if (!s || !s.n) return { title: "Nothing logged today yet", body: "Tap + and tell Claude what you ate today. It takes a minute.", tag: "evening", url };
  const parts = [];
  if (mjPending(d, L)) parts.push("Mounjaro injection not logged yet");
  if (s.c) return parts.length ? { title: "Before the day ends", body: parts[0] + ".", tag: "evening", url } : force ? { title: "Day complete", body: `${fmt(s.kcal)} kcal, ${Math.round(s.p)} g protein. Nice.`, tag: "evening", url } : null;
  const mw = missedWorkouts(s);
  if (mw.length) parts.push(mw.map(k => NAMES[k] || k).join(" and ") + " isn't ticked off yet");
  if ((s.meals || []).length < 3) parts.push("only " + (s.meals || []).join(" and ") + " logged");
  const pl = (s.pT || 170) - Math.round(s.p || 0);
  if (pl > 25) parts.push(pl + " g protein to go");
  if (!parts.length) return force ? { title: "All good today", body: `${fmt(s.kcal)} kcal, ${Math.round(s.p)} g protein logged.`, tag: "evening", url } : null;
  const t = parts.join(" · ");
  return { title: "Before the day ends", body: t[0].toUpperCase() + t.slice(1) + ".", tag: "evening", url };
}

/* ---------- Web Push: VAPID (RFC 8292) + aes128gcm payload (RFC 8291) ---------- */
const enc = new TextEncoder();
export const b64u = buf => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
export const unb64u = s => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((s.length + 3) % 4)), c => c.charCodeAt(0));
const cat = (...a) => { const o = new Uint8Array(a.reduce((n, x) => n + x.length, 0)); let i = 0; for (const x of a) { o.set(x, i); i += x.length; } return o; };

async function vapidJWT(env, aud) {
  const key = await crypto.subtle.importKey("jwk", JSON.parse(env.VAPID_PRIVATE), { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]);
  const h = b64u(enc.encode(JSON.stringify({ typ: "JWT", alg: "ES256" })));
  const c = b64u(enc.encode(JSON.stringify({ aud, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: APP })));
  const sig = await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, key, enc.encode(h + "." + c));
  return h + "." + c + "." + b64u(sig);
}
async function hkdf(salt, ikm, info, bytes) {
  const k = await crypto.subtle.importKey("raw", ikm, "HKDF", false, ["deriveBits"]);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: "HKDF", hash: "SHA-256", salt, info }, k, bytes * 8));
}
export async function encrypt(sub, plaintext) {
  const ua = unb64u(sub.keys.p256dh), auth = unb64u(sub.keys.auth);
  const as = await crypto.subtle.generateKey({ name: "ECDH", namedCurve: "P-256" }, true, ["deriveBits"]);
  const asPub = new Uint8Array(await crypto.subtle.exportKey("raw", as.publicKey));
  const uaKey = await crypto.subtle.importKey("raw", ua, { name: "ECDH", namedCurve: "P-256" }, false, []);
  const shared = new Uint8Array(await crypto.subtle.deriveBits({ name: "ECDH", public: uaKey }, as.privateKey, 256));
  const ikm = await hkdf(auth, shared, cat(enc.encode("WebPush: info\0"), ua, asPub), 32);
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const cek = await hkdf(salt, ikm, enc.encode("Content-Encoding: aes128gcm\0"), 16);
  const nonce = await hkdf(salt, ikm, enc.encode("Content-Encoding: nonce\0"), 12);
  const key = await crypto.subtle.importKey("raw", cek, "AES-GCM", false, ["encrypt"]);
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv: nonce }, key, cat(plaintext, new Uint8Array([2]))));
  const rs = new Uint8Array([0, 0, 16, 0]);
  return cat(salt, rs, new Uint8Array([asPub.length]), asPub, ct);
}
export async function sendPush(env, sub, msg) {
  if (!sub) return { ok: false, status: 0 };
  const body = await encrypt(sub, enc.encode(JSON.stringify(msg)));
  const jwt = await vapidJWT(env, new URL(sub.endpoint).origin);
  return fetch(sub.endpoint, { method: "POST", headers: { Authorization: `vapid t=${jwt}, k=${env.VAPID_PUBLIC}`, TTL: "43200", Urgency: "normal", "Content-Encoding": "aes128gcm", "Content-Type": "application/octet-stream" }, body });
}
