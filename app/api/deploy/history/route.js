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

export async function DELETE(req) {
  const denied = auth(req) || limit(req, "delete", 5);
  if (denied) return denied;
  const name = new URL(req.url).searchParams.get("name") || "";
  if (!/^[a-z0-9-]{1,52}$/.test(name)) return json({ error: "Nama tidak valid" }, 400);
  try {
    const project = await vercel(`/v9/projects/${name}`);
    const { deployments } = await vercel(`/v6/deployments?projectId=${project.id}&limit=100`);
    // Hanya project yang isinya dibuat lewat BINZZ DEPLOY yang boleh dihapus.
    if (!deployments.length || !deployments.every((d) => d.meta?.binzz))
      return json({ error: "Project ini tidak murni buatan BINZZ DEPLOY. Hapus lewat dashboard Vercel." }, 403);
    // Balasan hapus dari Vercel kosong (204).
    await vercel(`/v9/projects/${project.id}`, { method: "DELETE" });
    return json({ deleted: name });
  } catch (e) {
    return json({ error: e.message }, e.status || 502);
  }
}
