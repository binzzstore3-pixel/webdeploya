import { auth, json, limit, publicUrl, vercel } from "../../../lib/server";

export async function GET(req) {
  const denied = auth(req) || limit(req, "stats", 10);
  if (denied) return denied;
  try {
    const { deployments } = await vercel("/v6/deployments?limit=100");
    const mine = deployments.filter((d) => d.meta?.binzz).sort((a, b) => b.created - a.created);
    const state = (d) => d.state || d.readyState;
    const names = [...new Set(mine.map((d) => d.name))];

    const projects = await Promise.all(names.slice(0, 12).map(async (name) => {
      const list = mine.filter((d) => d.name === name);
      const ready = list.find((d) => state(d) === "READY");
      const [project, detail] = await Promise.all([
        vercel(`/v9/projects/${name}`).catch(() => null),
        ready ? vercel(`/v13/deployments/${ready.uid}`).catch(() => ready) : null,
      ]);
      return { name, status: state(list[0]), last: list[0].created, created: project?.createdAt, url: detail ? publicUrl(detail) : null };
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
