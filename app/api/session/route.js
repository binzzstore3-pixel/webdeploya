import { auth, configured, cookie, json, limit, newSession, same, sameOrigin } from "../../../lib/server";

export async function GET(req) {
  return json({ loggedIn: !auth(req) });
}

export async function POST(req) {
  if (!sameOrigin(req)) return json({ error: "Origin ditolak" }, 403);
  const limited = limit(req, "login", 5, 15 * 60000);
  if (limited) return limited;
  if (!configured()) return json({ error: "ADMIN_PASSWORD / AUTH_SECRET (min. 32 karakter) belum diatur" }, 500);
  const { password } = await req.json().catch(() => ({}));
  if (!same(String(password || ""), process.env.ADMIN_PASSWORD)) return json({ error: "Password salah" }, 401);
  return json({ ok: true }, 200, { "Set-Cookie": newSession() });
}

export async function DELETE(req) {
  return auth(req) || json({ ok: true }, 200, { "Set-Cookie": cookie("", 0) });
}q
