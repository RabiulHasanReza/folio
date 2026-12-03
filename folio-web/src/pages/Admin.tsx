import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { SiteHeader } from "../components/SiteHeader";
import { api } from "../lib/api";
import { useAuth } from "../lib/auth";
import type { ReviewT, Work } from "../lib/types";

type Stats = { pendingWorks: number; pendingReviews: number; works: number; users: number };
type U = { _id: string; name: string; email: string; role: string; createdAt: string };
type Tab = "works" | "reviews" | "library" | "users";

export default function Admin() {
  const { user, ready } = useAuth();
  const navigate = useNavigate();
  const [tab, setTab] = useState<Tab>("works");
  const [stats, setStats] = useState<Stats | null>(null);
  const [works, setWorks] = useState<Work[]>([]);
  const [reviews, setReviews] = useState<ReviewT[]>([]);
  const [library, setLibrary] = useState<Work[]>([]);
  const [users, setUsers] = useState<U[]>([]);

  const load = useCallback(() => {
    api.get<Stats>("/admin/stats").then(setStats);
    api.get<Work[]>("/admin/queue/works").then(setWorks);
    api.get<ReviewT[]>("/admin/queue/reviews").then(setReviews);
    api.get<{ items: Work[] }>("/works?limit=48").then((r) => setLibrary(r.items));
    api.get<U[]>("/admin/users").then(setUsers);
  }, []);
  useEffect(() => {
    if (ready && user?.role !== "admin") return navigate("/");
    if (user?.role === "admin") load();
  }, [ready, user, navigate, load]);
  if (user?.role !== "admin") return <div className="pg"><SiteHeader /></div>;

  const decideWork = async (id: string, status: "approved" | "rejected") => {
    const rejectionNote = status === "rejected" ? prompt("Optional note for the author:") ?? undefined : undefined;
    await api.patch(`/admin/works/${id}/status`, { status, rejectionNote }); load();
  };
  const decideReview = async (id: string, status: "approved" | "rejected") => { await api.patch(`/admin/reviews/${id}/status`, { status }); load(); };
  const removeWork = async (id: string) => { if (confirm("Delete this permanently, with its reviews and files?")) { await api.del(`/admin/works/${id}`); load(); } };

  return (
    <div className="pg">
      <SiteHeader />
      <main className="pg-main">
        <div className="eyebrow">BEHIND THE SHELVES</div>
        <h1 className="pg-title">Admin <em>dashboard.</em></h1>
        {stats && <p className="pg-muted">{stats.works} published · {stats.users} readers · {stats.pendingWorks} works and {stats.pendingReviews} reviews waiting · <Link to="/submit">Upload a book</Link></p>}
        <div className="genre-filters">
          {([["works", `Submissions (${works.length})`], ["reviews", `Reviews (${reviews.length})`], ["library", "Library"], ["users", "Readers"]] as [Tab, string][]).map(([t, l]) => (
            <button key={t} className={tab === t ? "selected" : ""} onClick={() => setTab(t)}>{l}</button>
          ))}
        </div>

        {tab === "works" && (works.length === 0 ? <p className="pg-muted">All caught up.</p> : works.map((w) => (
          <div className="pg-row-item" key={w._id}>
            <div><Link to={`/works/${w._id}`}><strong>{w.title}</strong></Link>
              <span className="pg-muted"> {w.type} · {w.author} · by {typeof w.submittedBy === "object" ? w.submittedBy.name : ""}</span></div>
            <div className="pg-actions"><button className="primary-button" onClick={() => decideWork(w._id, "approved")}>Approve</button>
              <button className="pg-ghost" onClick={() => decideWork(w._id, "rejected")}>Reject</button></div>
          </div>
        )))}

        {tab === "reviews" && (reviews.length === 0 ? <p className="pg-muted">No reviews waiting.</p> : reviews.map((r) => (
          <div className="pg-row-item" key={r._id}>
            <div><strong>{r.work?.title}</strong> <span className="pg-muted">{r.rating}/5 by {r.user.name}</span>{r.text && <p>“{r.text}”</p>}</div>
            <div className="pg-actions"><button className="primary-button" onClick={() => decideReview(r._id, "approved")}>Approve</button>
              <button className="pg-ghost" onClick={() => decideReview(r._id, "rejected")}>Reject</button></div>
          </div>
        )))}

        {tab === "library" && library.map((w) => (
          <div className="pg-row-item" key={w._id}>
            <div><Link to={`/works/${w._id}`}><strong>{w.title}</strong></Link><span className="pg-muted"> {w.type} · {w.author}</span></div>
            <button className="pg-ghost" onClick={() => removeWork(w._id)}>Delete</button>
          </div>
        ))}

        {tab === "users" && users.map((u) => (
          <div className="pg-row-item" key={u._id}><div><strong>{u.name}</strong><span className="pg-muted"> {u.email}</span></div><span className="pg-status approved">{u.role}</span></div>
        ))}
      </main>
    </div>
  );
}
