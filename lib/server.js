import { createHash, timingSafeEqual } from "node:crypto";

export const json = (data, status = 200) =>
  Response.json(data, { status, headers: { "Cache-Control": "no-store" } });

export async function vercel(path, { method = "GET", body } = {}) {
  const token = process.env.VERCEL_TOKEN;
  if (!token) throw Object.assign(new Error("VERCEL_TOKEN belum diatur di server"), { status: 500 });
  const url = new URL("https://api.vercel.com" + path);
  if (process.env.VERCEL_TEAM_ID) url.searchParams.set("teamId", process.env.VERCEL_TEAM_ID);
  const res = await fetch(url, {
    method,
    cache: "no-store",
    signal: AbortSignal.timeout(25000),
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(data.error?.message || `Vercel API error ${res.status}`), { status: res.status });
  return data;
}

// Rate limit in-memory: berlaku per instance serverless.
const hits = new Map();
export function limit(req, bucket, max, ms = 60000) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0].trim() || "local";
  const key = `${bucket}:${ip}`;
  const now = Date.now();
  if (hits.size > 5000) hits.clear();
  const list = (hits.get(key) || []).filter((t) => now - t < ms);
  list.push(now);
  hits.set(key, list);
  return list.length > max ? json({ error: "Terlalu banyak permintaan. Coba lagi sebentar." }, 429) : null;
}

const hash = (s) => createHash("sha256").update(s).digest();
export function auth(req) {
  const pass = process.env.ADMIN_PASSWORD;
  if (!pass) return json({ error: "ADMIN_PASSWORD belum diatur di server" }, 500);
  const given = decodeURIComponent(req.headers.get("x-admin-password") || "");
  if (timingSafeEqual(hash(given), hash(pass))) return null;
  return limit(req, "badpass", 5, 15 * 60000) || json({ error: "Password admin salah" }, 401);
}

export const publicUrl = (d) => {
  const host = [...(d.alias || [])].sort((a, b) => a.length - b.length)[0] || d.url;
  return host ? `https://${host}` : null;
};
q
