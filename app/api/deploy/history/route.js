import { auth, json, limit, publicUrl, vercel } from "../../../../lib/server";

export async function GET(req) {
  const denied = auth(req) || limit(req, "history", 10);
  if (denied) return denied;
  try {
    const { deployments } = await vercel("/v6/deployments?limit=100");
    const mine = deployments.filter((d) => d.meta?.binzz).slice(0, 20);
    const items = await Promise.all(mine.map(async (d) => {
      const detail = await vercel(`/v13/deployments/${d.uid}`).catch(() => d);
      return { id: d.uid, name: d.name, date: d.created, url: publicUrl(detail), status: d.state || d.readyState };
    }));
    return json({ items });
  } catch (e) {
    return json({ error: e.message }, e.status || 502);
  }
}
