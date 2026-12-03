import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { SiteHeader } from "../components/SiteHeader";
import { BookCover, Stars } from "../components/BookCover";
import { Icon } from "../components/Icon";
import { api } from "../lib/api";
import { useAuth } from "../lib/auth";
import { toBook } from "../lib/types";
import type { ReviewT, Work } from "../lib/types";

export default function WorkPage() {
  const { id } = useParams();
  const { user, savedIds, toggleSaved } = useAuth();
  const navigate = useNavigate();
  const [work, setWork] = useState<Work | null>(null);
  const [reviews, setReviews] = useState<ReviewT[]>([]);
  const [rating, setRating] = useState(0);
  const [text, setText] = useState("");
  const [note, setNote] = useState("");
  const [missing, setMissing] = useState(false);

  useEffect(() => {
    api.get<Work>(`/works/${id}`).then(setWork).catch(() => setMissing(true));
    api.get<ReviewT[]>(`/works/${id}/reviews`).then(setReviews).catch(() => {});
  }, [id]);

  async function review(e: FormEvent) {
    e.preventDefault();
    if (!user) return navigate("/login");
    try { setNote((await api.post<{ message: string }>(`/works/${id}/reviews`, { rating, text })).message); setText(""); }
    catch (err) { setNote((err as Error).message); }
  }
  async function setVisibility(action: "hide" | "restore") {
    try { const w = await api.patch<Work>(`/admin/works/${id}/${action}`); setWork((cur) => (cur ? { ...cur, status: w.status } : cur)); }
    catch (err) { setNote((err as Error).message); }
  }
  if (missing) return <div className="pg"><SiteHeader /><main className="pg-main"><h1 className="pg-title">We couldn’t find that story.</h1><Link to="/" className="text-link">Back home</Link></main></div>;
  if (!work) return <div className="pg"><SiteHeader /></div>;
  const book = toBook(work);
  const isSaved = savedIds.includes(work._id);
  const submitter = typeof work.submittedBy === "object" ? work.submittedBy.name : "";

  return (
    <div className="pg">
      <SiteHeader />
      <main className="pg-main pg-work">
        <aside className="pg-work-aside">
          <div className="pg-cover"><BookCover book={book} /></div>
          <div className="detail-rating"><Stars /><strong>{book.rating}</strong><span>({book.count} readers)</span></div>
          <button className={`save-button ${isSaved ? "is-saved" : ""}`} onClick={() => (user ? toggleSaved(work._id) : navigate("/login"))}>
            <Icon name="bookmark" size={16} />{isSaved ? "On your reading list" : "Save for a slower day"}
          </button>
          {user?.role === "admin" && work.status === "approved" && <button className="pg-ghost" onClick={() => setVisibility("hide")}>Hide from Discover</button>}
          {user?.role === "admin" && work.status === "hidden" && <button className="pg-ghost" onClick={() => setVisibility("restore")}>Restore to Discover</button>}
          {work.fileUrl && <a className="primary-button pg-download" href={work.fileUrl} target="_blank" rel="noreferrer">Read the full book <Icon name="arrow" size={16} /></a>}
        </aside>
        <article>
          <div className="eyebrow">{work.type.toUpperCase()}{work.genre ? ` · ${work.genre.toUpperCase()}` : ""}</div>
          <h1 className="pg-title">{work.title}</h1>
          <p className="detail-author">by {work.author}{work.year ? ` · ${work.year}` : ""}</p>
          {work.status !== "approved" && <p className="pg-status pending">This is {work.status}. Only you and the admin can see it.</p>}
          {work.body ? <div className={`pg-body ${work.type === "poem" ? "poem" : ""}`}>{work.body}</div> : work.excerpt && <div className="excerpt"><span className="excerpt-label">A passage to get lost in</span><p>{work.excerpt}</p></div>}
          {submitter && <p className="pg-muted">Shared by {submitter}</p>}

          <section className="pg-reviews">
            <h2>Between readers</h2>
            {reviews.length === 0 && <p className="pg-muted">No reader notes yet.</p>}
            {reviews.map((r) => (
              <div className="reader-review" key={r._id}>
                <div className="review-person"><span className="review-avatar">{r.user.name.slice(0, 1)}</span>
                  <div><strong>{r.user.name}</strong><span className="pg-rated">{r.rating} / 5</span></div></div>
                {r.text && <p>“{r.text}”</p>}
              </div>
            ))}
            {work.status === "approved" && (
              <form onSubmit={review} className="pg-form">
                <div className="your-rating"><span>Leave a little stardust.</span>
                  <div>{[1, 2, 3, 4, 5].map((n) => (
                    <button type="button" key={n} className={rating >= n ? "rated" : ""} aria-label={`Rate ${n} out of 5 stars`} onClick={() => setRating(n)}><Icon name="star" size={21} /></button>
                  ))}</div></div>
                <label className="pg-field">Your thoughts (optional)<textarea rows={3} maxLength={2000} value={text} onChange={(e) => setText(e.target.value)} /></label>
                <button className="primary-button" disabled={!rating}>Send for approval</button>
                {note && <p className="pg-muted" role="status">{note}</p>}
              </form>
            )}
          </section>
        </article>
      </main>
    </div>
  );
}
