import { auth, json, limit, publicUrl, vercel } from "../../../lib/server";
import { db } from "../../../lib/db";

export async function GET(req) {
  const denied = auth(req) || limit(req, "stats", 20);
  if (denied) return denied;
  try {
    const [{ deployments }, rows] = await Promise.all([
      vercel("/v6/deployments?limit=100"),
      db("?select=project_name,url&status=eq.READY&order=created_at.desc&limit=200").catch(() => []),
    ]);
    const mine = deployments.filter((d) => d.meta?.binzz).sort((a, b) => b.created - a.created);
    const state = (d) => d.state || d.readyState;
    const names = [...new Set(mine.map((d) => d.name))];

    const projects = await Promise.all(names.slice(0, 12).map(async (name) => {
      const list = mine.filter((d) => d.name === name);
      let url = rows.find((r) => r.project_name === name)?.url || null;
      // Hanya tanya Vercel kalau URL belum tercatat di database.
      const ready = !url && list.find((d) => state(d) === "READY");
      if (ready) url = publicUrl(await vercel(`/v13/deployments/${ready.uid}`).catch(() => ready));
      return { name, status: state(list[0]), last: list[0].created, url };
    }));

    return json({
      totalProjects: names.length,
      total: mine.length,
      ready: mine.filter((d) => state(d) === "READY").length,
      failed: mine.filter((d) => state(d) === "ERROR").length,
      dates: mine.map((d) => d.created),
      projects,
    });
  } catch (e) {
    return json({ error: e.message }, e.status || 502);
  }
}
