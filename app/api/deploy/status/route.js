import { auth, json, limit, publicUrl, vercel } from "../../../../lib/server";

export async function GET(req) {
  const id = new URL(req.url).searchParams.get("id");
  if (!id) {
    const limited = limit(req, "ping", 20);
    if (limited) return limited;
    try { await vercel("/v2/user"); return json({ connected: true }); }
    catch { return json({ connected: false }); }
  }
  const denied = auth(req) || limit(req, "status", 90);
  if (denied) return denied;
  if (!/^dpl_\w+$/.test(id)) return json({ error: "ID tidak valid" }, 400);
  try {
    const d = await vercel(`/v13/deployments/${id}`);
    // Alias publik bisa muncul sedikit setelah status READY.
    const state = d.readyState === "READY" && !d.aliasAssigned && !d.aliasError ? "BUILDING" : d.readyState;
    return json({ state, name: d.name, url: publicUrl(d), error: d.errorMessage || d.aliasError?.message });
  } catch (e) {
    return json({ error: e.message }, e.status || 502);
  }
}
