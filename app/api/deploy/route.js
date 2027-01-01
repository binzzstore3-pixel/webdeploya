import { auth, json, limit, vercel } from "../../../lib/server";

export const runtime = "nodejs";
export const maxDuration = 60;

const MAX = 2 * 1024 * 1024;
const NAME = /^[a-z0-9](?:[a-z0-9-]{0,50}[a-z0-9])?$/;
const BLOCKED = /coinhive|cryptonight|coin-?imp|webminepool|deepminer/i;

export async function POST(req) {
  const denied = auth(req) || limit(req, "deploy", 5);
  if (denied) return denied;
  if (Number(req.headers.get("content-length")) > MAX + 10000) return json({ error: "File maksimal 2 MB" }, 413);

  const form = await req.formData().catch(() => null);
  const name = String(form?.get("name") || "");
  const file = form?.get("file");
  if (!NAME.test(name) || name.includes("---")) return json({ error: "Nama website tidak valid" }, 400);
  if (!file?.arrayBuffer || !/\.html?$/i.test(file.name)) return json({ error: "File harus berformat .html atau .htm" }, 400);
  if (!file.size || file.size > MAX) return json({ error: "File kosong atau lebih dari 2 MB" }, 400);

  const buf = Buffer.from(await file.arrayBuffer());
  const text = buf.toString("utf8");
  if (buf.includes(0) || !/<(!doctype html|html|head|body)[\s>]/i.test(text)) return json({ error: "Isi file bukan HTML yang valid" }, 400);
  if (BLOCKED.test(text)) return json({ error: "File ditolak: terdeteksi script penambang kripto" }, 400);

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
          // Jangan menimpa project yang bukan dibuat lewat aplikasi ini.
          const { deployments } = await vercel(`/v6/deployments?projectId=${project.id}&limit=20`);
          if (deployments.length && !deployments.some((d) => d.meta?.binzz))
            throw new Error("Nama ini sudah dipakai project lain di akun Vercel Anda. Gunakan nama lain.");
        } catch (e) {
          if (e.status !== 404) throw e;
          project = await vercel("/v11/projects", { method: "POST", body: { name, framework: null } });
        }
        send({ step: 3 });
        const d = await vercel("/v13/deployments?skipAutoDetectionConfirmation=1", {
          method: "POST",
          body: {
            name,
            project: project.id,
            target: "production",
            meta: { binzz: "1" },
            projectSettings: { framework: null },
            files: [{ file: "index.html", data: buf.toString("base64"), encoding: "base64" }],
          },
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
