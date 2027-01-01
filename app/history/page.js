"use client";
import { useState } from "react";
import { Shell, usePassword, headers } from "../components/ui";

export default function History() {
  const [pass, setPass] = usePassword();
  const [items, setItems] = useState(null);
  const [msg, setMsg] = useState("");
  const [confirmId, setConfirmId] = useState(null);
  const [busy, setBusy] = useState(false);

  async function load(e) {
    e.preventDefault();
    setMsg("Memuat…");
    try {
      const r = await fetch("/api/deploy/history", { headers: headers(pass) });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error);
      setItems(d.items);
      setMsg(d.items.length ? "" : "Belum ada deployment.");
    } catch (err) { setItems(null); setMsg(err.message); }
  }

  async function remove(name) {
    setBusy(true);
    setMsg("Menghapus…");
    try {
      const r = await fetch(`/api/deploy/history?name=${encodeURIComponent(name)}`, { method: "DELETE", headers: headers(pass) });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error);
      setItems((list) => list.filter((x) => x.name !== name));
      setMsg(`${name} sudah dihapus.`);
    } catch (err) { setMsg(err.message); }
    setConfirmId(null);
    setBusy(false);
  }

  return (
    <Shell title="Riwayat Deployment" subtitle="20 deployment terbaru yang dibuat lewat aplikasi ini.">
      <form onSubmit={load} className="glass flex flex-wrap items-end gap-3 p-5">
        <label className="flex-1">Password Admin<input type="password" required className="field" value={pass} onChange={(e) => setPass(e.target.value)} /></label>
        <button className="glow">Muat Riwayat</button>
      </form>
      <p role="status" className="mt-3">{msg}</p>
      <ul className="mt-3 space-y-3">
        {items?.map((d) => (
          <li key={d.id} className="glass p-4">
            <b>{d.name}</b>
            <p className="text-sm text-slate-400">{new Date(d.date).toLocaleString("id-ID")} | Status: {d.status}</p>
            <p className="mb-2 break-all text-sm text-cyan-300">{d.url}</p>
            <div className="flex flex-wrap gap-2">
              {d.url && <a className="btn2" href={d.url} target="_blank" rel="noopener noreferrer">Buka Website</a>}
              {confirmId === d.id ? (
                <>
                  <button className="btn2 !border-red-400 text-red-300" disabled={busy} onClick={() => remove(d.name)}>Ya, hapus {d.name}</button>
                  <button className="btn2" disabled={busy} onClick={() => setConfirmId(null)}>Batal</button>
                </>
              ) : (
                <button className="btn2 text-red-300" disabled={busy} onClick={() => setConfirmId(d.id)}>Hapus</button>
              )}
            </div>
          </li>
        ))}
      </ul>
    </Shell>
  );
}
