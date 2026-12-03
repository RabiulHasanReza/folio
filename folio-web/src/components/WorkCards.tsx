import { Link } from "react-router-dom";
import { BookCover } from "./BookCover";
import { Icon } from "./Icon";
import type { Book } from "../lib/types";

export function BookCard({ book }: { book: Book }) {
  return (
    <Link to={`/works/${book.id}`} className="pg-card-book">
      <div className="pg-cover-sm"><BookCover book={book} /></div>
      <strong>{book.title}</strong>
      <span>{book.author}</span>
    </Link>
  );
}

// Stories and poems are read, not shelved: a text-first card with a preview of the writing.
export function TextCard({ work }: { work: Book }) {
  return (
    <Link to={`/works/${work.id}`} className={`pg-card-text ${work.type}`}>
      <span className="by">{work.type}{work.genre ? ` · ${work.genre}` : ""}</span>
      <h3>{work.title}</h3>
      <p>{work.excerpt}</p>
      <span className="by">{work.author}</span>
    </Link>
  );
}

const SECTIONS = [
  { type: "book", path: "/books", eyebrow: "THE BOOKSHELF", title: <>Every spine has <em>a world inside.</em></>, link: "All books" },
  { type: "story", path: "/stories", eyebrow: "SHORT & SWEET", title: <>Stories for <em>a quiet hour.</em></>, link: "All stories" },
  { type: "poem", path: "/poems", eyebrow: "A FEW LINES, A LONG ECHO", title: <>Poems to <em>sit with.</em></>, link: "All poems" },
] as const;

export function WorkSections({ works }: { works: Book[] }) {
  return (
    <>
      {SECTIONS.map((s) => {
        const items = works.filter((w) => w.type === s.type).slice(0, s.type === "book" ? 5 : 3);
        if (!items.length) return null;
        return (
          <section className="discovery-section" key={s.type}>
            <div className="section-top">
              <div>
                <div className="eyebrow">{s.eyebrow}</div>
                <h2>{s.title}</h2>
              </div>
              <Link to={s.path} className="text-link">{s.link} <Icon name="arrow" size={18} /></Link>
            </div>
            <div className={`pg-cards ${s.type === "book" ? "books" : ""}`}>
              {items.map((w) => (s.type === "book" ? <BookCard key={w.id} book={w} /> : <TextCard key={w.id} work={w} />))}
            </div>
          </section>
        );
      })}
    </>
  );
}
