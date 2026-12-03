import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { SiteHeader } from "../components/SiteHeader";
import { BookCard, TextCard } from "../components/WorkCards";
import { api } from "../lib/api";
import { toBook } from "../lib/types";
import type { Book, Work } from "../lib/types";

const COPY = {
  book: { eyebrow: "THE BOOKSHELF", title: <>Every spine has <em>a world inside.</em></>, empty: "No books yet." },
  story: { eyebrow: "SHORT & SWEET", title: <>Stories for <em>a quiet hour.</em></>, empty: "No stories yet." },
  poem: { eyebrow: "A FEW LINES, A LONG ECHO", title: <>Poems to <em>sit with.</em></>, empty: "No poems yet." },
};

export default function Browse({ type }: { type: "book" | "story" | "poem" }) {
  const [items, setItems] = useState<Book[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [q, setQ] = useState("");
  const [genre, setGenre] = useState("All");
  const copy = COPY[type];

  useEffect(() => {
    setLoaded(false); setItems([]); setQ(""); setGenre("All");
    api.get<{ items: Work[] }>(`/works?type=${type}&limit=48`).then((r) => setItems(r.items.map(toBook))).finally(() => setLoaded(true));
  }, [type]);

  const genres = ["All", ...Array.from(new Set(items.map((i) => i.genre).filter(Boolean)))];
  const shown = items.filter((i) => (genre === "All" || i.genre === genre) && `${i.title} ${i.author}`.toLowerCase().includes(q.toLowerCase()));

  return (
    <div className="pg">
      <SiteHeader />
      <main className="pg-main">
        <div className="eyebrow">{copy.eyebrow}</div>
        <h1 className="pg-title">{copy.title}</h1>
        <div className="pg-filters">
          <input className="pg-search" placeholder="Search by title or author" value={q} onChange={(e) => setQ(e.target.value)} />
          <div className="genre-filters">
            {genres.map((g) => <button key={g} className={genre === g ? "selected" : ""} onClick={() => setGenre(g)}>{g}</button>)}
          </div>
        </div>
        {loaded && shown.length === 0 && <p className="pg-muted">{copy.empty} <Link to="/submit">Share one</Link></p>}
        <div className={`pg-cards ${type === "book" ? "books" : ""}`}>
          {shown.map((w) => (type === "book" ? <BookCard key={w.id} book={w} /> : <TextCard key={w.id} work={w} />))}
        </div>
      </main>
    </div>
  );
}
