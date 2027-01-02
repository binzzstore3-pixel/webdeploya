"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

const APP = process.env.NEXT_PUBLIC_APP_NAME || "BINZZ DEPLOY";
const TABS = [["/", "🚀", "Deploy"], ["/history", "🕘", "Riwayat"], ["/dashboard", "📊", "Dashboard"]];
const LINKS = [
  ["💰", "Penghasil Cuan", process.env.NEXT_PUBLIC_CUAN_URL],
  ["📘", "Tutorial Deploy", process.env.NEXT_PUBLIC_TUTORIAL_URL || "https://vercel.com/docs/deployments"],
  ["☕", "Saweria", process.env.NEXT_PUBLIC_SAWERIA_URL],
  ["💬", "Saluran WhatsApp", process.env.NEXT_PUBLIC_WHATSAPP_URL],
];

export function Shell({ title, subtitle, children }) {
  const path = usePathname();
  const [online, setOnline] = useState(null);
  const [logged, setLogged] = useState(null);
  const [password, setPassword] = useState("");
  const [note, setNote] = useState("");

  useEffect(() => {
    fetch("/api/deploy/status").then((r) => r.json()).then((d) => setOnline(!!d.connected)).catch(() => setOnline(false));
    fetch("/api/session").then((r) => r.json()).then((d) => setLogged(!!d.loggedIn)).catch(() => setLogged(false));
  }, []);
    useEffect(() => {
    const block = (e) => { if (e.target.closest?.("a")) e.preventDefault(); };
    document.addEventListener("contextmenu", block);
    return () => document.removeEventListener("contextmenu", block);
  }, []);

  useEffect(() => {
    if (!note) return;
    const t = setTimeout(() => setNote(""), 4000);
    return () => clearTimeout(t);
  }, [note]);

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
    <main className="mx-auto max-w-2xl px-4 pb-32 pt-5">
      <header className="mb-8 flex items-center justify-between gap-3">
        <Link href="/" className="flex items-center gap-2 font-extrabold">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br from-cyan-300 via-blue-500 to-purple-500 shadow-lg shadow-blue-500/50">⚡</span>
          {APP}
        </Link>
        {logged && <button className="btn2 text-sm" onClick={logout}>Keluar</button>}
      </header>

      <p className="mb-2 flex items-center gap-2 text-sm text-slate-300" role="status">
        <span className={`h-2.5 w-2.5 rounded-full ${online === null ? "bg-yellow-300" : online ? "bg-emerald-400 shadow-[0_0_10px_#34d399]" : "bg-red-400"}`} />
        {online === null ? "Memeriksa Vercel…" : online ? "Vercel terhubung" : "Vercel tidak terhubung"}
      </p>
      <h1 className="bg-gradient-to-r from-white via-cyan-200 to-purple-300 bg-clip-text text-4xl font-extrabold leading-tight text-transparent">{title}</h1>
      <p className="mb-6 mt-2 text-slate-400">{subtitle}</p>

      {logged === null && <div className="glass h-48 animate-pulse" />}
      {logged === false && (
        <form onSubmit={login} className="glass space-y-4 p-6">
          <label className="block">Password Admin<input type="password" required className="field" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" /></label>
          <button className="glow w-full">Masuk</button>
        </form>
      )}
      {logged && children}

      <div className="mt-8 grid grid-cols-2 gap-3">
        {LINKS.map(([icon, label, url]) => {
          const inner = <><span className="mr-2 text-xl">{icon}</span><span className="text-sm">{label}</span></>;
          return url
            ? <a key={label} className="btn2 !justify-start !py-4" href={url} target="_blank" rel="noopener noreferrer">{inner}</a>
            : <button key={label} className="btn2 !justify-start !py-4" onClick={() => setNote(`Link ${label} belum diatur.`)}>{inner}</button>;
        })}
      </div>

      {note && <p role="alert" className="glass fixed inset-x-4 bottom-28 z-20 mx-auto max-w-md p-4 text-sm text-yellow-200">{note}</p>}

      <nav className="glass fixed inset-x-3 bottom-[calc(.75rem+env(safe-area-inset-bottom))] z-10 mx-auto flex max-w-md gap-1 p-2">
        {TABS.map(([href, icon, label]) => (
          <Link key={href} href={href} aria-current={path === href ? "page" : undefined}
            className={`flex flex-1 flex-col items-center rounded-2xl py-2 text-xs transition ${path === href ? "bg-gradient-to-br from-cyan-400/25 to-purple-500/30 text-cyan-200" : "text-slate-400"}`}>
            <span className="text-xl">{icon}</span>{label}
          </Link>
        ))}
      </nav>
    </main>
  );
}

// Dipertahankan agar halaman lama tetap jalan.
export const usePassword = () => ["session", () => {}];
export const headers = () => ({});
