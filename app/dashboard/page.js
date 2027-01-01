"use client";
import { useCallback, useEffect, useState } from "react";
import { Shell } from "../components/ui";

function Content() {
  const [data, setData] = useState(null);
  const [msg, setMsg] = useState("");

  const load = useCallback(async () => {
    setMsg("");
    try {
      const r = await fetch("/api/stats");
      const d = await r.json();
      if (!r.ok) throw new Error(d.error);
      setData(d);
    } catch (e) { setMsg(e.message); }
  }, []);

  useEffect(() => { load(); }, [load]);

  async function remove(name) {
    if (data.busy) return;
    const typed = window.prompt(`Ketik "${name}" untuk menghapus project ini permanen`);
    if (typed !== name) return;
    const r = await fetch(`/api/deploy/history?name=${encodeURIComponent(name)}`, { method: "DELETE" });
    const d = await r.json();
    if (!r.ok) return setMsg(d.error);
    await load();
    setMsg(`${name} sudah dihapus.`);
  }

  if (!data) return msg ? <p className="text-red-300">{msg}</p> : <div className="glass h-48 animate-pulse" />;

  const days = [...Array(7)].map((_, i) => {
    const day = new Date();
    day.setDate(day.getDate() - (6 - i));
    const count = data.dates.filter((t) => new Date(t).toDateString() === day.toDateString()).length;
    return { label: day.toLocaleDateString("id-ID", { weekday: "short" }), count };
  });
  const max = Math.max(1, ...days.map((d) => d.count));
  const cards = [["Project", data.totalProjects], ["Deployment", data.total], ["Berhasil", data.ready], ["Gagal", data.failed]];

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3">
        {cards.map(([label, value]) => (
          <div key={label} className="glass p-4"><p className="text-sm text-slate-400">{label}</p><p className="text-3xl font-extrabold text-cyan-300">{value}</p></div>
        ))}
      </div>
      <div className="glass p-4">
        <p className="mb-3">Aktivitas 7 hari</p>
        <div className="flex h-32 items-end gap-2">
          {days.map((d, i) => (
            <div key={i} className="flex h-full flex-1 flex-col items-center justify-end gap-1 text-xs">
              <span>{d.count}</span>
              <div className="w-full rounded-t bg-gradient-to-t from-purple-500 to-cyan-400" style={{ height: `${(d.count / max) * 70}%` }} />
              <span className="text-slate-400">{d.label}</span>
            </div>
          ))}
        </div>
      </div>
      <button className="btn2 w-full" onClick={load}>Refresh</button>
      {msg && <p role="status">{msg}</p>}
      {!data.projects.length && <p>Belum ada project.</p>}
      {data.projects.map((p) => (
        <div key={p.name} className="glass p-4">
          <b>{p.name}</b>
          <p className="text-sm text-slate-400">{p.status} | {new Date(p.last).toLocaleString("id-ID")}</p>
          <p className="break-all text-sm text-cyan-300">{p.url}</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {p.url && <a className="btn2" href={p.url} target="_blank" rel="noopener noreferrer">Buka Website</a>}
            <button className="btn2 text-red-300" onClick={() => remove(p.name)}>Hapus</button>
          </div>
        </div>
      ))}
    </div>
  );
}

export default function Dashboard() {
  return <Shell title="Dashboard" subtitle="Ringkasan dari 100 deployment terbaru."><Content /></Shell>;
}
