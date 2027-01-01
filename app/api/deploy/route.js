import { auth, json, limit, vercel } from "../../../lib/server";

export const runtime = "nodejs";
export const maxDuration = 60;

const MAX = 4 * 1024 * 1024;
const NAME = /^[a-z0-9](?:[a-z0-9-]{0,50}[a-z0-9])?$/;
const FILENAME = /^[A-Za-z0-9_][A-Za-z0-9._ ()-]{0,80}$/;
const TYPES = /\.(html?|css|js|png|jpe?g|gif|webp|svg|ico)$/i;
const BLOCKED = /coinhive|cryptonight|coin-?imp|webminepool|deepminer/i;

export async function POST(req) {
  const denied = auth(req) || limit(req, "deploy", 5);
  if (denied) return denied;
  if (Number(req.headers.get("content-length")) > MAX + 20000) return json({ error: "Total file maksimal 4 MB" }, 413);

  const form = await req.formData().catch(() => null);
  const name = String(form?.get("name") || "");
  const uploads = (form?.getAll("files") || []).filter((f) => f?.arrayBuffer);
  if (!NAME.test(name) || name.includes("---")) return json({ error: "Nama website tidak valid" }, 400);
  if (!uploads.length || uploads.length > 30) return json({ error: "Pilih 1 sampai 30 file" }, 400);
  if (uploads.reduce((n, f) => n + f.size, 0) > MAX) return json({ error: "Total file maksimal 4 MB" }, 400);

  const htmlCount = uploads.filter((f) => /\.html?$/i.test(f.name)).length;
  const seen = new Set();
  const files = [];
  for (const f of uploads) {
    if (!FILENAME.test(f.name) || !TYPES.test(f.name) || /^(middleware|proxy)\.js$/i.test(f.name))
      return json({ error: `File tidak diizinkan: ${f.name}` }, 400);
    const isHtml = /\.html?$/i.test(f.name);
    let path = f.name;
    // Satu-satunya file HTML otomatis jadi index.html.
    if (isHtml && (htmlCount === 1 || /^index\.html?$/i.test(path))) path = "index.html";
    if (seen.has(path)) return json({ error: `Nama file ganda: ${path}` }, 400);
    seen.add(path);
    const buf = Buffer.from(await f.arrayBuffer());
    if (/\.(html?|js|svg)$/i.test(path) && BLOCKED.test(buf.toString("utf8")))
      return json({ error: `File ditolak (penambang kripto): ${f.name}` }, 400);
    files.push({ file: path, data: buf.toString("base64"), encoding: "base64" });
  }
  if (!seen.has("index.html")) return json({ error: "Harus ada file index.html" }, 400);

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      const send = (o) => { try { controller.enqueue(encoder.encode(JSON.stringify(o) + "\n")); } catch {} };
      try {
        send({ step: 1 });
        await vercel("/v2/user");
        send({ step: 2 });
        let project;
        try {
          project = await vercel(`/v9/projects/${name}`);
          const { deployments } = await vercel(`/v6/deployments?projectId=${project.id}&limit=20`);
          if (deployments.length && !deployments.some((d) => d.meta?.binzz))
            throw new Error("Nama ini sudah dipakai project lain. Gunakan nama lain.");
        } catch (e) {
          if (e.status !== 404) throw e;
          project = await vercel("/v11/projects", { method: "POST", body: { name, framework: null } });
        }
        send({ step: 3 });
        const d = await vercel("/v13/deployments?skipAutoDetectionConfirmation=1", {
          method: "POST",
          body: { name, project: project.id, target: "production", meta: { binzz: "1" }, projectSettings: { framework: null }, files },
        });
        send({ step: 4, id: d.id });
      } catch (e) {
        send({ error: e.message });
      }
      controller.close();
    },
  });
  return new Response(stream, { headers: { "Content-Type": "application/x-ndjson", "Cache-Control": "no-store" } });
}
