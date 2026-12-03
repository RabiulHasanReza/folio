import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { SiteHeader } from "../components/SiteHeader";
import { api } from "../lib/api";
import { useAuth } from "../lib/auth";
import type { ReviewT, Work } from "../lib/types";

type Stats = { pendingWorks: number; pendingReviews: number; works: number; users: number };
type U = { _id: string; name: string; email: string; role: string; createdAt: string };
type Tab = "works" | "reviews" | "library" | "hidden" | "users";

export default function Admin() {
  const { user, ready } = useAuth();
  const navigate = useNavigate();
  const [tab, setTab] = useState<Tab>("works");
  const [filter, setFilter] = useState("all");
  const [stats, setStats] = useState<Stats | null>(null);
  const [works, setWorks] = useState<Work[]>([]);
  const [reviews, setReviews] = useState<ReviewT[]>([]);
  const [library, setLibrary] = useState<Work[]>([]);
  const [hidden, setHidden] = useState<Work[]>([]);
  const [users, setUsers] = useState<U[]>([]);
  const [error, setError] = useState("");

  const load = useCallback(() => {
    api.get<Stats>("/admin/stats").then(setStats);
    api.get<Work[]>("/admin/queue/works").then(setWorks);
    api.get<ReviewT[]>("/admin/queue/reviews").then(setReviews);
    api.get<Work[]>("/admin/works?status=approved").then(setLibrary);
    api.get<Work[]>("/admin/works?status=hidden").then(setHidden);
    api.get<U[]>("/admin/users").then(setUsers);
  }, []);
  useEffect(() => {
    if (ready && user?.role !== "admin") { navigate("/"); return; }
    if (user?.role === "admin") load();
  }, [ready, user, navigate, load]);
  if (user?.role !== "admin") return <div className="pg"><SiteHeader /></div>;

  const run = async (fn: () => Promise<unknown>) => { setError(""); try { await fn(); load(); } catch (e) { setError((e as Error).message); } };
  const decideWork = (id: string, status: "approved" | "rejected") =>
    run(() => api.patch(`/admin/works/${id}/status`, { status, rejectionNote: status === "rejected" ? prompt("Optional note for the author:") ?? undefined : undefined }));
  const decideReview = (id: string, status: "approved" | "rejected") => run(() => api.patch(`/admin/reviews/${id}/status`, { status }));
  const hide = (w: Work) => confirm(`Hide “${w.title}” from Discover? You can restore it anytime.`) && run(() => api.patch(`/admin/works/${w._id}/hide`));
  const restore = (w: Work) => run(() => api.patch(`/admin/works/${w._id}/restore`));
  const remove = (w: Work) => confirm(`Delete “${w.title}” permanently, with its reviews and files? This can’t be undone.`) && run(() => api.del(`/admin/works/${w._id}`));

  const byType = (list: Work[]) => list.filter((w) => filter === "all" || w.type === filter);
  const by = (w: Work) => (typeof w.submittedBy === "object" ? w.submittedBy.name : "");
  const Row = ({ w, children }: { w: Work; children: React.ReactNode }) => (
    <div className="pg-row-item">
      <div><Link to={`/works/${w._id}`}><strong>{w.title}</strong></Link><span className="pg-muted"> {w.type} · {w.author}{by(w) ? ` · by ${by(w)}` : ""}</span></div>
      <div className="pg-actions">{children}</div>
    </div>
  );

  return (
    <div className="pg">
      <SiteHeader />
      <main className="pg-main">
        <div className="eyebrow">BEHIND THE SHELVES</div>
        <h1 className="pg-title">Admin <em>dashboard.</em></h1>
        {stats && <p className="pg-muted">{stats.works} live · {stats.users} readers · {stats.pendingWorks} works and {stats.pendingReviews} reviews waiting · <Link to="/submit">Upload a book, story or poem</Link></p>}
        <div className="genre-filters">
          {([["works", `Submissions (${works.length})`], ["reviews", `Reviews (${reviews.length})`], ["library", `Live (${library.length})`], ["hidden", `Hidden (${hidden.length})`], ["users", "Readers"]] as [Tab, string][]).map(([t, l]) => (
            <button key={t} className={tab === t ? "selected" : ""} onClick={() => setTab(t)}>{l}</button>
          ))}
        </div>
        {(tab === "library" || tab === "hidden") && (
          <div className="genre-filters">
            {["all", "book", "story", "poem"].map((f) => <button key={f} className={filter === f ? "selected" : ""} onClick={() => setFilter(f)}>{f === "all" ? "Everything" : f[0].toUpperCase() + f.slice(1) + "s"}</button>)}
          </div>
        )}
        {error && <p className="pg-error" role="alert">{error}</p>}

        {tab === "works" && (works.length === 0 ? <p className="pg-muted">All caught up.</p> : works.map((w) => (
          <Row w={w} key={w._id}>
            <button className="primary-button" onClick={() => decideWork(w._id, "approved")}>Approve</button>
            <button className="pg-ghost" onClick={() => decideWork(w._id, "rejected")}>Reject</button>
          </Row>
        )))}

        {tab === "reviews" && (reviews.length === 0 ? <p className="pg-muted">No reviews waiting.</p> : reviews.map((r) => (
          <div className="pg-row-item" key={r._id}>
            <div><strong>{r.work?.title}</strong> <span className="pg-muted">{r.rating}/5 by {r.user.name}</span>{r.text && <p>“{r.text}”</p>}</div>
            <div className="pg-actions">
              <button className="primary-button" onClick={() => decideReview(r._id, "approved")}>Approve</button>
              <button className="pg-ghost" onClick={() => decideReview(r._id, "rejected")}>Reject</button>
            </div>
          </div>
        )))}

        {tab === "library" && (byType(library).length === 0 ? <p className="pg-muted">Nothing live here.</p> : byType(library).map((w) => (
          <Row w={w} key={w._id}><button className="pg-ghost" onClick={() => hide(w)}>Hide from Discover</button></Row>
        )))}

        {tab === "hidden" && (byType(hidden).length === 0 ? <p className="pg-muted">Nothing hidden.</p> : byType(hidden).map((w) => (
          <Row w={w} key={w._id}>
            <button className="primary-button" onClick={() => restore(w)}>Restore</button>
            <button className="pg-ghost" onClick={() => remove(w)}>Delete forever</button>
          </Row>
        )))}

        {tab === "users" && users.map((u) => (
          <div className="pg-row-item" key={u._id}><div><strong>{u.name}</strong><span className="pg-muted"> {u.email}</span></div><span className="pg-status approved">{u.role}</span></div>
        ))}
      </main>
    </div>
  );
}
