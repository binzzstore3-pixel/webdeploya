"use client";
import { useState } from "react";
import { Shell, usePassword, headers } from "./components/ui";

const STEPS = ["Memvalidasi file", "Menghubungkan ke Vercel", "Membuat project", "Mengunggah source code", "Melakukan deployment", "Deployment berhasil"];
const NAME = /^[a-z0-9](?:[a-z0-9-]{0,50}[a-z0-9])?$/;

export default function Home() {
  const [pass, setPass] = usePassword();
  const [name, setName] = useState("");
  const [files, setFiles] = useState([]);
  const [step, setStep] = useState(-1);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);
  const [copied, setCopied] = useState("Salin URL");
  const nameOk = NAME.test(name) && !name.includes("---");

  function pick(e) {
    const added = Array.from(e.target.files);
    e.target.value = "";
    setFiles((old) => [...old.filter((o) => !added.some((a) => a.name === o.name)), ...added]);
    setError("");
  }

  async function poll(id) {
    for (let i = 0; i < 100; i++) {
      const r = await fetch(`/api/deploy/status?id=${id}`, { headers: headers(pass) });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error);
      if (d.state === "READY") return d;
      if (["ERROR", "CANCELED"].includes(d.state)) throw new Error(d.error || "Deployment gagal di Vercel");
      await new Promise((ok) => setTimeout(ok, 2000));
    }
    throw new Error("Deployment masih diproses. Cek halaman Riwayat.");
  }

  async function deploy(e) {
    e.preventDefault();
    setError(""); setResult(null); setStep(-1); setCopied("Salin URL");
    if (!pass) return setError("Masukkan password admin.");
    if (!nameOk) return setError("Nama: huruf kecil, angka, dan tanda hubung.");
    if (!files.length) return setError("Pilih file dulu.");
    if (files.reduce((n, f) => n + f.size, 0) > 4 * 1024 * 1024) return setError("Total file lebih dari 4 MB.");
    setBusy(true); setStep(0);
    try {
      const body = new FormData();
      body.set("name", name);
      files.forEach((f) => body.append("files", f));
      const res = await fetch("/api/deploy", { method: "POST", headers: headers(pass), body });
      if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || `Gagal (${res.status})`);
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "", id = null;
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop();
        for (const line of lines.filter(Boolean)) {
          const m = JSON.parse(line);
          if (m.error) throw new Error(m.error);
          setStep(m.step);
          if (m.id) id = m.id;
        }
      }
      if (!id) throw new Error("Koneksi terputus. Cek halaman Riwayat.");
      setResult(await poll(id));
      setStep(6);
    } catch (err) {
      setError(err.message);
    }
    setBusy(false);
  }

  return (
    <Shell title="Website Deploy" subtitle="Deploy Website ke Vercel dengan Mudah">
      <form onSubmit={deploy} className="glass space-y-4 p-5">
        <label className="block">Password Admin
          <input type="password" className="field" value={pass} onChange={(e) => setPass(e.target.value)} autoComplete="current-password" />
        </label>
        <label className="block">Nama Website
          <input className="field" placeholder="sourcecode-produk" value={name} maxLength={52} autoCapitalize="none" onChange={(e) => setName(e.target.value.toLowerCase().replace(/\s+/g, "-"))} />
          {name && !nameOk && <small className="text-red-300">Gunakan a-z, 0-9, dan tanda hubung di tengah.</small>}
        </label>
        <div>Upload File
          <label className="field flex cursor-pointer items-center gap-3">
            <span className="rounded-lg bg-blue-600 px-3 py-1 text-sm">Pilih File</span>
            <span className="text-slate-300">{files.length ? `${files.length} file dipilih` : "index.html, CSS, JS, gambar (maks. 4 MB)"}</span>
            <input type="file" multiple accept=".html,.htm,.css,.js,.png,.jpg,.jpeg,.gif,.webp,.svg,.ico" className="sr-only" onChange={pick} />
          </label>
          {files.length > 0 && (
            <div className="mt-2 text-sm text-slate-300">
              <ul>{files.map((f) => <li key={f.name} className="break-all">{f.name}</li>)}</ul>
              <button type="button" className="btn2 mt-2" disabled={busy} onClick={() => setFiles([])}>Kosongkan pilihan</button>
            </div>
          )}
        </div>
        <button disabled={busy} className="glow w-full">{busy ? "⏳ MEMPROSES…" : "⚡ DEPLOY SEKARANG"}</button>
        {error && <p role="alert" className="text-red-300">{error}</p>}
      </form>
      {step >= 0 && (
        <ol className="glass mt-4 space-y-2 p-5" aria-live="polite">
          {STEPS.map((s, i) => (
            <li key={s} className={i <= step ? "text-white" : "text-slate-500"}>
              {i < step || (step >= 5 && result) ? "✅" : i === step ? (error ? "❌" : "⏳") : "○"} {s}
            </li>
          ))}
        </ol>
      )}
      {result && (
        <section className="glass mt-4 space-y-2 p-5">
          <h2 className="text-xl font-bold text-emerald-300">Deployment berhasil 🎉</h2>
          <p>Project: {result.name}</p>
          <p>Status: {result.state}</p>
          <p className="break-all text-cyan-300">{result.url}</p>
          <div className="flex flex-wrap gap-2">
            <a className="glow" href={result.url} target="_blank" rel="noopener noreferrer">Buka Website</a>
            <button className="btn2" onClick={() => navigator.clipboard.writeText(result.url).then(() => setCopied("Tersalin ✓"), () => setCopied("Gagal menyalin"))}>{copied}</button>
          </div>
        </section>
      )}
    </Shell>
  );
}
