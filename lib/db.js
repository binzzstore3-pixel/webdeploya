export async function db(query = "", { method = "GET", body, prefer } = {}) {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!url || !key) throw new Error("Supabase belum diatur");
  const headers = { apikey: key, "Content-Type": "application/json" };
  if (key.startsWith("eyJ")) headers.Authorization = `Bearer ${key}`;
  if (prefer) headers.Prefer = prefer;
  const res = await fetch(`${url.replace(/\/$/, "")}/rest/v1/deployments${query}`, {
    method, headers, cache: "no-store", body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`Supabase error ${res.status}: ${text.slice(0, 200)}`);
  return text ? JSON.parse(text) : null;
}

export const save = (d, url) =>
  db("?on_conflict=id", {
    method: "POST",
    prefer: "resolution=merge-duplicates,return=minimal",
    body: {
      id: d.id,
      project_name: d.name,
      url,
      status: d.readyState,
      file_count: Number(d.meta?.files) || null,
      created_at: new Date(d.createdAt).toISOString(),
    },
  });
