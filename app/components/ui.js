"use client";
import Link from "next/link";
import { useEffect, useState } from "react";

const APP = process.env.NEXT_PUBLIC_APP_NAME || "BINZZ DEPLOY";
const LINKS = [
  ["Penghasil Cuan", process.env.NEXT_PUBLIC_CUAN_URL, "NEXT_PUBLIC_CUAN_URL"],
  ["Tutorial Deploy", process.env.NEXT_PUBLIC_TUTORIAL_URL || "https://vercel.com/docs/deployments", "NEXT_PUBLIC_TUTORIAL_URL"],
  ["Saweria", process.env.NEXT_PUBLIC_SAWERIA_URL, "NEXT_PUBLIC_SAWERIA_URL"],
  ["Saluran WhatsApp", process.env.NEXT_PUBLIC_WHATSAPP_URL, "NEXT_PUBLIC_WHATSAPP_URL"],
];

export function Shell({ title, subtitle, children }) {
  const [online, setOnline] = useState(null);
  const [note, setNote] = useState("");
  useEffect(() => {
    fetch("/api/deploy/status").then((r) => r.json()).then((d) => setOnline(!!d.connected)).catch(() => setOnline(false));
  }, []);
  return (
    <main className="mx-auto max-w-2xl px-4 py-8">
      <header className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <Link href="/" className="text-lg font-extrabold tracking-wide"><span className="text-cyan-300">⚡</span> {APP}</Link>
        <span role="status" className="glass !rounded-full px-3 py-1 text-xs">
          <i className={`mr-2 inline-block h-2 w-2 rounded-full ${online === null ? "bg-yellow-300" : online ? "bg-emerald-400" : "bg-red-400"}`} />
          {online === null ? "Memeriksa Vercel…" : online ? "Vercel terhubung" : "Vercel tidak terhubung"}
        </span>
      </header>
      <nav className="mb-6 flex gap-2"><Link className="btn2" href="/">Deploy</Link><Link className="btn2" href="/history">Riwayat</Link></nav>
      <h1 className="bg-gradient-to-r from-cyan-300 via-blue-400 to-purple-400 bg-clip-text text-4xl font-extrabold text-transparent">{title}</h1>
      <p className="mb-6 mt-2 text-slate-300">{subtitle}</p>
      {children}
      <div className="mt-8 grid grid-cols-2 gap-3">
        {LINKS.map(([label, url, env]) => url
          ? <a key={label} className="btn2" href={url} target="_blank" rel="noopener noreferrer">{label}</a>
          : <button key={label} className="btn2" onClick={() => setNote(`Link ${label} belum diatur. Isi ${env} lalu redeploy.`)}>{label}</button>)}
      </div>
      {note && <p role="status" className="mt-3 text-sm text-yellow-200">{note}</p>}
    </main>
  );
}

export function usePassword() {
  const [pass, set] = useState("");
  useEffect(() => { try { set(sessionStorage.getItem("binzz") || ""); } catch {} }, []);
  return [pass, (v) => { set(v); try { sessionStorage.setItem("binzz", v); } catch {} }];
}
export const headers = (pass) => ({ "x-admin-password": encodeURIComponent(pass) });
