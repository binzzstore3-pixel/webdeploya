import { createHash, createHmac, timingSafeEqual } from "node:crypto";

export const json = (data, status = 200, headers = {}) =>
  Response.json(data, { status, headers: { "Cache-Control": "no-store", ...headers } });

export async function vercel(path, { method = "GET", body, raw, headers = {} } = {}) {
  const token = process.env.VERCEL_TOKEN;
  if (!token) throw Object.assign(new Error("VERCEL_TOKEN belum diatur"), { status: 500 });
  const url = new URL("https://api.vercel.com" + path);
  if (process.env.VERCEL_TEAM_ID) url.searchParams.set("teamId", process.env.VERCEL_TEAM_ID);
  const res = await fetch(url, {
    method,
    cache: "no-store",
    signal: AbortSignal.timeout(25000),
    headers: { Authorization: `Bearer ${token}`, "Content-Type": raw ? "application/octet-stream" : "application/json", ...headers },
    body: raw || (body ? JSON.stringify(body) : undefined),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(data.error?.message || `Vercel API error ${res.status}`), { status: res.status });
  return data;
}

const hits = new Map();
export function limit(req, bucket, max, ms = 60000) {
  const key = `${bucket}:${req.headers.get("x-forwarded-for")?.split(",")[0] || "local"}`;
  const now = Date.now();
  if (hits.size > 5000) hits.clear();
  const list = (hits.get(key) || []).filter((t) => now - t < ms);
  list.push(now);
  hits.set(key, list);
  return list.length > max ? json({ error: "Terlalu banyak permintaan. Coba lagi nanti." }, 429) : null;
}

const hash = (s) => createHash("sha256").update(s).digest();
export const same = (a, b) => timingSafeEqual(hash(a), hash(b));
export const configured = () => Boolean(process.env.ADMIN_PASSWORD && process.env.AUTH_SECRET?.length >= 32);
const sign = (exp) => createHmac("sha256", process.env.AUTH_SECRET + process.env.ADMIN_PASSWORD).update(exp).digest("hex");

export const cookie = (value, age) => `binzz=${value}; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=${age}`;
export function newSession() {
  const exp = String(Date.now() + 8 * 3600000);
  return cookie(`${exp}.${sign(exp)}`, 8 * 3600);
}

export function sameOrigin(req) {
  try { return new URL(req.headers.get("origin")).host === req.headers.get("host"); }
  catch { return false; }
}

export function auth(req) {
  if (!configured()) return json({ error: "ADMIN_PASSWORD / AUTH_SECRET belum diatur" }, 500);
  if (req.method !== "GET" && !sameOrigin(req)) return json({ error: "Origin ditolak" }, 403);
  const [, exp, sig] = (req.headers.get("cookie") || "").match(/(?:^|; )binzz=(\d+)\.([a-f0-9]+)/) || [];
  return exp && Number(exp) > Date.now() && same(sig, sign(exp)) ? null : json({ error: "Silakan login dulu" }, 401);
}

export const publicUrl = (d) => {
  const host = [...(d.alias || [])].sort((a, b) => a.length - b.length)[0] || d.url;
  return host ? `https://${host}` : null;
};
