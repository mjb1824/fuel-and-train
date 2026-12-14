// Deploys worker.js to Cloudflare and points the app at it.
// Needs a Cloudflare API token ("Edit Cloudflare Workers" template): either CF_API_TOKEN in the
// environment, or a network secret for api.cloudflare.com that the session proxy injects.
// First run creates the VAPID key pair; the private key goes straight into a Worker secret and is
// never written to the repository. Usage: node worker/deploy.mjs
import fs from "node:fs";
import path from "node:path";

const NAME = "fuel-train-push";
const DIR = path.dirname(new URL(import.meta.url).pathname);
const API = "https://api.cloudflare.com/client/v4";
const auth = { Authorization: "Bearer " + (process.env.CF_API_TOKEN || "injected-by-proxy") };

async function cf(method, p, body, headers = {}, tries = 0) {
  const r = await fetch(API + p, { method, headers: { ...auth, ...(body && !(body instanceof FormData) ? { "content-type": "application/json" } : {}), ...headers }, body: body instanceof FormData ? body : body ? JSON.stringify(body) : undefined });
  const j = await r.json().catch(() => ({}));
  if (r.status === 429 && tries < 6) { await new Promise(res => setTimeout(res, 15000 * (tries + 1))); return cf(method, p, body, headers, tries + 1); }
  if (!j.success) throw new Error(`${method} ${p} → ${r.status} ${JSON.stringify(j.errors || j).slice(0, 300)}`);
  return j.result;
}
const b64u = b => Buffer.from(b).toString("base64url");

const accts = await cf("GET", "/accounts");
if (!accts.length) throw new Error("This token can't see any Cloudflare account");
const A = accts[0].id;
console.log("Account:", accts[0].name);

// KV namespace
const nss = await cf("GET", `/accounts/${A}/storage/kv/namespaces?per_page=100`);
let ns = nss.find(n => n.title === NAME);
if (!ns) ns = await cf("POST", `/accounts/${A}/storage/kv/namespaces`, { title: NAME });
console.log("KV:", ns.id);

// VAPID keys: reuse the public key the app already has, unless --new-keys
const appPath = path.join(DIR, "..", "app.js");
let app = fs.readFileSync(appPath, "utf8");
const m = app.match(/const PUSH_URL="([^"]*)",VAPID_PUB="([^"]*)"/);
if (!m) throw new Error("PUSH_URL/VAPID_PUB line not found in app.js");
let pub = m[2], priv = null;
if (!pub || process.argv.includes("--new-keys")) {
  const kp = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"]);
  pub = b64u(await crypto.subtle.exportKey("raw", kp.publicKey));
  priv = JSON.stringify(await crypto.subtle.exportKey("jwk", kp.privateKey));
  console.log("Made a new VAPID key pair (phones must turn reminders on again)");
}

// Upload the script
const bindings = [{ type: "kv_namespace", name: "KV", namespace_id: ns.id }, { type: "plain_text", name: "VAPID_PUBLIC", text: pub }, { type: "ai", name: "AI" }];
if (priv) bindings.push({ type: "secret_text", name: "VAPID_PRIVATE", text: priv });
const fd = new FormData();
fd.append("metadata", new Blob([JSON.stringify({ main_module: "worker.js", compatibility_date: "2026-11-01", bindings, keep_bindings: priv ? [] : ["secret_text"] })], { type: "application/json" }));
fd.append("worker.js", new Blob([fs.readFileSync(path.join(DIR, "worker.js"))], { type: "application/javascript+module" }), "worker.js");
await cf("PUT", `/accounts/${A}/workers/scripts/${NAME}`, fd);
console.log("Script uploaded");


// workers.dev address
let sub = null;
try { sub = (await cf("GET", `/accounts/${A}/workers/subdomain`)).subdomain; } catch (e) {}
if (!sub) { sub = "fueltrain-" + Math.random().toString(36).slice(2, 8); await cf("PUT", `/accounts/${A}/workers/subdomain`, { subdomain: sub }); }
await cf("POST", `/accounts/${A}/workers/scripts/${NAME}/subdomain`, { enabled: true, previews_enabled: false });
await cf("PUT", `/accounts/${A}/workers/scripts/${NAME}/schedules`, [{ cron: "0 * * * *" }]);
console.log("Hourly schedule set");
const url = `https://${NAME}.${sub}.workers.dev`;
console.log("Live at:", url);

app = app.replace(m[0], `const PUSH_URL="${url}",VAPID_PUB="${pub}"`);
fs.writeFileSync(appPath, app);
console.log("app.js now points at the Worker. Bump the version and push to publish.");
