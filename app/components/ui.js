"use client";
import Link from "next/link";
import { useEffect, useState } from "react";

const APP = process.env.NEXT_PUBLIC_APP_NAME || "BINZZ DEPLOY";
const LINKS = [
  ["Penghasil Cuan", process.env.NEXT_PUBLIC_CUAN_URL],
  ["Tutorial Deploy", process.env.NEXT_PUBLIC_TUTORIAL_URL || "https://vercel.com/docs/deployments"],
  ["Saweria", process.env.NEXT_PUBLIC_SAWERIA_URL],
  ["Saluran WhatsApp", process.env.NEXT_PUBLIC_WHATSAPP_URL],
];

export function Shell({ title, subtitle, children }) {
  const [online, setOnline] = useState(null);
  const [logged, setLogged] = useState(null);
  const [password, setPassword] = useState("");
  const [note, setNote] = useState("");

  useEffect(() => {
    fetch("/api/deploy/status").then((r) => r.json()).then((d) => setOnline(!!d.connected)).catch(() => setOnline(false));
    fetch("/api/session").then((r) => r.json()).then((d) => setLogged(!!d.loggedIn)).catch(() => setLogged(false));
  }, []);

  async function login(e) {
    e.preventDefault();
    try {
      const r = await fetch("/api/session", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ password }) });
      if (!r.ok) return setNote((await r.json()).error);
      setPassword(""); setNote(""); setLogged(true);
    } catch { setNote("Gagal terhubung ke server."); }
  }

  async function logout() {
    await fetch("/api/session", { method: "DELETE" });
    setLogged(false);
  }

  return (
    <main className="mx-auto max-w-2xl px-4 py-8">
      <header className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <Link href="/" className="text-lg font-extrabold">⚡ {APP}</Link>
        <span className="glass !rounded-full px-3 py-1 text-xs">{online === null ? "Memeriksa…" : online ? "🟢 Vercel terhubung" : "🔴 Vercel tidak terhubung"}</span>
      </header>
      <nav className="mb-6 flex gap-2">
        <Link className="btn2" href="/">Deploy</Link>
        <Link className="btn2" href="/history">Riwayat</Link>
          <Link className="btn2" href="/dashboard">Dashboard</Link>
        {logged && <button className="btn2" onClick={logout}>Keluar</button>}
      </nav>
      <h1 className="bg-gradient-to-r from-cyan-300 via-blue-400 to-purple-400 bg-clip-text text-4xl font-extrabold text-transparent">{title}</h1>
      <p className="mb-6 mt-2 text-slate-300">{subtitle}</p>
      {logged === null && <div className="glass h-40 animate-pulse" />}
      {logged === false && (
        <form onSubmit={login} className="glass space-y-4 p-5">
          <label className="block">Password Admin<input type="password" required className="field" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" /></label>
          <button className="glow w-full">Masuk</button>
        </form>
      )}
      {logged && children}
      <div className="mt-8 grid grid-cols-2 gap-3">
        {LINKS.map(([label, url]) => url
          ? <a key={label} className="btn2" href={url} target="_blank" rel="noopener noreferrer">{label}</a>
          : <button key={label} className="btn2" onClick={() => setNote(`Link ${label} belum diatur.`)}>{label}</button>)}
      </div>
      {note && <p role="status" className="mt-3 text-sm text-yellow-200">{note}</p>}
    </main>
  );
}

// Login kini memakai cookie; fungsi ini menjaga halaman lama tetap jalan.
export const usePassword = () => ["session", () => {}];
export const headers = () => ({});
