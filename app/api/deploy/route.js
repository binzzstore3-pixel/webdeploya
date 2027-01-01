import { createHash } from "node:crypto";
import JSZip from "jszip";
import { auth, json, limit, vercel } from "../../../lib/server";

export const runtime = "nodejs";
export const maxDuration = 60;

const NAME = /^[a-z0-9](?:[a-z0-9-]{0,50}[a-z0-9])?$/;
const TYPES = /\.(html?|css|js|mjs|json|txt|xml|webmanifest|png|jpe?g|gif|webp|avif|svg|ico|woff2?|ttf|otf|mp3|mp4|pdf)$/i;
const FORBIDDEN = /^api\/|^(middleware|proxy)\.m?js$|^(package|vercel)\.json$/i;

function read(entry, max) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    const stream = entry.nodeStream("nodebuffer");
    stream.on("data", (c) => {
      size += c.length;
      if (size > max) { stream.pause(); reject(new Error("Isi ZIP terlalu besar (maks. 20 MB)")); }
      else chunks.push(c);
    });
    stream.on("error", reject);
    stream.on("end", () => resolve(Buffer.concat(chunks)));
  });
}

async function unzip(file) {
  const zip = await JSZip.loadAsync(Buffer.from(await file.arrayBuffer()));
  const entries = Object.values(zip.files).filter((e) => !e.dir && !/(^|\/)(\.|__MACOSX)/.test(e.name));
  if (entries.length > 200) throw new Error("Maksimal 200 file di dalam ZIP");
  if (entries.some((e) => /(^|\/)\.\.(\/|$)|^\/|\\/.test(e.unsafeOriginalName || e.name))) throw new Error("ZIP berisi path berbahaya");
  // Buang folder pembungkus jika index.html ada di dalamnya.
  const index = entries.map((e) => e.name).filter((n) => /(^|\/)index\.html$/i.test(n)).sort((a, b) => a.length - b.length)[0];
  if (!index) throw new Error("ZIP harus berisi index.html");
  const root = index.slice(0, -"index.html".length);
  const out = [];
  let total = 0;
  for (const e of entries.filter((x) => x.name.startsWith(root))) {
    const data = await read(e, 20 * 1024 * 1024 - total);
    total += data.length;
    const path = e.name.slice(root.length);
    out.push({ path: /^index\.html$/i.test(path) ? "index.html" : path, data });
  }
  return out;
}

async function collect(uploads) {
  if (uploads.length === 1 && /\.zip$/i.test(uploads[0].name)) return unzip(uploads[0]);
  const single = uploads.filter((f) => /\.html?$/i.test(f.name)).length === 1;
  return Promise.all(uploads.map(async (f) => ({
    path: (/\.html?$/i.test(f.name) && single) || /^index\.html?$/i.test(f.name) ? "index.html" : f.name,
    data: Buffer.from(await f.arrayBuffer()),
  })));
}

export async function POST(req) {
  const denied = auth(req) || limit(req, "deploy", 5);
  if (denied) return denied;
  if (Number(req.headers.get("content-length")) > 4.2 * 1024 * 1024) return json({ error: "Upload maksimal 4 MB" }, 413);

  const form = await req.formData().catch(() => null);
  const name = String(form?.get("name") || "");
  const uploads = (form?.getAll("files") || []).filter((f) => f?.arrayBuffer);
  if (!NAME.test(name) || name.includes("---")) return json({ error: "Nama website tidak valid" }, 400);
  if (!uploads.length || uploads.length > 30) return json({ error: "Pilih 1 ZIP atau sampai 30 file" }, 400);

  let files;
  try {
    files = await collect(uploads);
    const bad = files.find((f) => !TYPES.test(f.path) || FORBIDDEN.test(f.path));
    if (bad) throw new Error(`File tidak diizinkan: ${bad.path}`);
    if (new Set(files.map((f) => f.path)).size !== files.length) throw new Error("Ada nama file ganda");
    if (!files.some((f) => f.path === "index.html")) throw new Error("Harus ada index.html");
    if (files.some((f) => /\.(html?|m?js|svg)$/i.test(f.path) && /coinhive|cryptonight|webminepool/i.test(f.data.toString())))
      throw new Error("Terdeteksi script penambang kripto");
  } catch (e) {
    return json({ error: e.message }, 400);
  }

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
          if (deployments.length && !deployments.some((d) => d.meta?.binzz)) throw new Error("Nama ini sudah dipakai project lain.");
        } catch (e) {
          if (e.status !== 404) throw e;
          project = await vercel("/v11/projects", { method: "POST", body: { name, framework: null } });
        }
        send({ step: 3 });
        const refs = files.map((f) => ({ file: f.path, sha: createHash("sha1").update(f.data).digest("hex"), size: f.data.length }));
        for (let i = 0; i < files.length; i += 6) {
          await Promise.all(files.slice(i, i + 6).map((f, j) =>
            vercel("/v2/files", { method: "POST", raw: f.data, headers: { "x-vercel-digest": refs[i + j].sha } })));
        }
        const d = await vercel("/v13/deployments?skipAutoDetectionConfirmation=1", {
          method: "POST",
          body: { name, project: project.id, target: "production", meta: { binzz: "1" }, projectSettings: { framework: null }, files: refs },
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
