import { useState } from "react";
import type { FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { SiteHeader } from "../components/SiteHeader";
import { api } from "../lib/api";
import { useAuth } from "../lib/auth";

export default function Submit() {
  const { user, ready } = useAuth();
  const navigate = useNavigate();
  const [type, setType] = useState<"book" | "story" | "poem">("story");
  const [f, setF] = useState({ title: "", author: "", year: "", genre: "", quote: "", excerpt: "", body: "" });
  const [cover, setCover] = useState<File | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [rights, setRights] = useState(false);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setF({ ...f, [k]: e.target.value });

  if (ready && !user) return <div className="pg"><SiteHeader /><main className="pg-main pg-narrow"><h1 className="pg-title">Sign in to share.</h1><Link className="primary-button" to="/login">Sign in</Link></main></div>;

  async function submit(e: FormEvent) {
    e.preventDefault(); setBusy(true); setMsg("");
    const fd = new FormData();
    fd.append("type", type); fd.append("rightsConfirmed", String(rights));
    Object.entries(f).forEach(([k, v]) => v && fd.append(k, v));
    if (cover) fd.append("cover", cover);
    if (file && type === "book") fd.append("file", file);
    try {
      await api.post("/works", fd);
      navigate("/me");
    } catch (err) { setMsg((err as Error).message); } finally { setBusy(false); }
  }

  return (
    <div className="pg">
      <SiteHeader />
      <main className="pg-main pg-narrow">
        <div className="eyebrow">{user?.role === "admin" ? "ADD TO THE COLLECTION" : "SHARE WITH READERS"}</div>
        <h1 className="pg-title">Add a <em>{type}.</em></h1>
        <p className="pg-muted">{user?.role === "admin" ? "Admin uploads are published right away." : "Submissions are reviewed before they appear in the library."}</p>
        <form onSubmit={submit} className="pg-form">
          <div className="genre-filters">
            {(["story", "poem", "book"] as const).map((t) => (
              <button type="button" key={t} className={type === t ? "selected" : ""} onClick={() => setType(t)}>{t[0].toUpperCase() + t.slice(1)}</button>
            ))}
          </div>
          <label className="pg-field">Title<input value={f.title} onChange={set("title")} required maxLength={200} /></label>
          <label className="pg-field">Author<input value={f.author} onChange={set("author")} required maxLength={120} /></label>
          <div className="pg-row">
            <label className="pg-field">Year<input value={f.year} onChange={set("year")} maxLength={10} /></label>
            <label className="pg-field">Genre<input value={f.genre} onChange={set("genre")} maxLength={50} /></label>
          </div>
          <label className="pg-field">A favorite line (optional)<input value={f.quote} onChange={set("quote")} maxLength={300} /></label>
          {type === "book"
            ? <label className="pg-field">Excerpt<textarea rows={5} value={f.excerpt} onChange={set("excerpt")} maxLength={4000} /></label>
            : <label className="pg-field">Your {type}<textarea rows={14} value={f.body} onChange={set("body")} required maxLength={200000} /></label>}
          <label className="pg-field">Cover image (JPG, PNG or WebP)<input type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => setCover(e.target.files?.[0] ?? null)} /></label>
          {type === "book" && <label className="pg-field">Book file (PDF or EPUB, up to 25 MB)<input type="file" accept=".pdf,.epub,application/pdf,application/epub+zip" onChange={(e) => setFile(e.target.files?.[0] ?? null)} /></label>}
          <label className="pg-check"><input type="checkbox" checked={rights} onChange={(e) => setRights(e.target.checked)} required />
            I wrote this, or it is in the public domain, or I have permission to share it.</label>
          {msg && <p className="pg-error" role="alert">{msg}</p>}
          <button className="primary-button" disabled={busy || !rights}>{busy ? "Uploading…" : "Submit"}</button>
        </form>
      </main>
    </div>
  );
}
