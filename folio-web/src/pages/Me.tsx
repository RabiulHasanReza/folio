import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { SiteHeader } from "../components/SiteHeader";
import { api } from "../lib/api";
import { useAuth } from "../lib/auth";
import type { ReviewT, Work } from "../lib/types";

export default function Me() {
  const { user, ready, logout } = useAuth();
  const navigate = useNavigate();
  const [works, setWorks] = useState<Work[]>([]);
  const [reviews, setReviews] = useState<ReviewT[]>([]);
  useEffect(() => {
    if (ready && !user) { navigate("/login"); return; }
    if (!user) return;
    api.get<Work[]>("/me/submissions").then(setWorks).catch(() => {});
    api.get<ReviewT[]>("/me/reviews").then(setReviews).catch(() => {});
  }, [ready, user, navigate]);
  if (!user) return <div className="pg"><SiteHeader /></div>;
  return (
    <div className="pg">
      <SiteHeader />
      <main className="pg-main">
        <div className="eyebrow">YOUR CORNER</div>
        <h1 className="pg-title">Hello, <em>{user.name.split(" ")[0]}.</em></h1>
        <p className="pg-muted">{user.email} · <button className="text-link" onClick={() => { logout(); navigate("/"); }}>Sign out</button></p>
        <section className="pg-section"><h2>My submissions</h2>
          {works.length === 0 && <p className="pg-muted">Nothing yet. <Link to="/submit">Share a story</Link></p>}
          {works.map((w) => (
            <div className="pg-row-item" key={w._id}>
              <div><Link to={`/works/${w._id}`}><strong>{w.title}</strong></Link><span className="pg-muted"> {w.type} · {w.author}</span>
                {w.status === "rejected" && w.rejectionNote && <p className="pg-muted">Note: {w.rejectionNote}</p>}</div>
              <span className={`pg-status ${w.status}`}>{w.status}</span>
            </div>
          ))}
        </section>
        <section className="pg-section"><h2>My reviews</h2>
          {reviews.length === 0 && <p className="pg-muted">You haven’t reviewed anything yet.</p>}
          {reviews.map((r) => (
            <div className="pg-row-item" key={r._id}>
              <div><strong>{r.work?.title}</strong><span className="pg-muted"> {r.rating}/5{r.text ? ` · “${r.text}”` : ""}</span></div>
              <span className={`pg-status ${r.status}`}>{r.status}</span>
            </div>
          ))}
        </section>
      </main>
    </div>
  );
}
