import { useEffect, useRef, useState } from "react";
import type { CSSProperties, PointerEvent as ReactPointerEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Icon } from "../components/Icon";
import { BookCover, Stars } from "../components/BookCover";
import { api } from "../lib/api";
import { useAuth } from "../lib/auth";
import { toBook } from "../lib/types";
import { WorkSections } from "../components/WorkCards";
import type { Book, ReviewT, Work } from "../lib/types";

export default function Landing() {
  const { user, savedIds, toggleSaved } = useAuth();
  const navigate = useNavigate();
  const [works, setWorks] = useState<Book[]>([]);
  const [genres, setGenres] = useState<string[]>([]);
  const [topReview, setTopReview] = useState<ReviewT | null>(null);
  const [active, setActive] = useState(2);
  const [revealed, setRevealed] = useState<string | null>(null);
  const [isRevealing, setIsRevealing] = useState(false);
  const [selected, setSelected] = useState<Book | null>(null);
  const [panel, setPanel] = useState<"library" | "saved" | "about" | null>(null);
  const saved = savedIds;
  const [query, setQuery] = useState("");
  const [genre, setGenre] = useState("All books");
  const [userRating, setUserRating] = useState<Record<string, number>>({});
  const [toast, setToast] = useState("");
  const searchRef = useRef<HTMLInputElement>(null);
  const modalRef = useRef<HTMLDivElement>(null);
  const heroRevealRef = useRef<HTMLDivElement>(null);
  const swipeStart = useRef<{ x: number; y: number } | null>(null);
  const didSwipe = useRef(false);

  useEffect(() => {
    api.get<{ items: Work[] }>("/works?limit=48").then((r) => {
      const list = r.items.map(toBook);
      setWorks(list);
      setActive((i) => Math.min(i, Math.max(0, Math.min(list.length, 7) - 1)));
    }).catch(() => setToast("Couldn’t reach the library. Is the server running?"));
    api.get<string[]>("/works/genres").then(setGenres).catch(() => {});
  }, []);
  // Bookshelf: works with uploaded covers first, up to seven
  const books = [...works].sort((x, y) => Number(!!y.coverUrl) - Number(!!x.coverUrl)).slice(0, 7);
  const current = books[active] ?? books[0];
  useEffect(() => {
    setTopReview(null);
    if (selected) api.get<ReviewT[]>(`/works/${selected.id}/reviews`).then((r) => setTopReview(r[0] ?? null)).catch(() => {});
  }, [selected]);

  useEffect(() => {
    const hidePreview = () => setIsRevealing(false);
    window.addEventListener("scroll", hidePreview, { passive: true });
    window.addEventListener("blur", hidePreview);
    return () => {
      window.removeEventListener("scroll", hidePreview);
      window.removeEventListener("blur", hidePreview);
    };
  }, []);

  function followCursor(event: ReactPointerEvent<HTMLElement>) {
    if ((event.pointerType !== "mouse" && event.pointerType !== "pen") || event.buttons) return;
    if ((event.target as Element).closest("[data-shelf-book]")) {
      setIsRevealing(false);
      return;
    }
    const bounds = event.currentTarget.getBoundingClientRect();
    heroRevealRef.current?.style.setProperty("--reveal-x", `${event.clientX - bounds.left}px`);
    heroRevealRef.current?.style.setProperty("--reveal-y", `${event.clientY - bounds.top}px`);
    setIsRevealing(true);
  }

  useEffect(() => {
    if (!selected && !panel) return;
    const previousFocus = document.activeElement as HTMLElement;
    document.body.style.overflow = "hidden";
    modalRef.current?.focus();
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setSelected(null);
        setPanel(null);
      }
      if (e.key === "Tab") {
        const elements = modalRef.current?.querySelectorAll<HTMLElement>(
          'button, input, a[href], [tabindex="0"]',
        );
        if (!elements?.length) return;
        const first = elements[0],
          last = elements[elements.length - 1];
        if (
          e.shiftKey &&
          (document.activeElement === first || document.activeElement === modalRef.current)
        ) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener("keydown", key);
    return () => {
      document.body.style.overflow = "";
      document.removeEventListener("keydown", key);
      previousFocus?.focus();
    };
  }, [selected, panel]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(""), 2600);
      return () => clearTimeout(t);
    }
  }, [toast]);

  async function toggleSave(book: Book) {
    if (!user) return navigate("/login");
    const nowSaved = await toggleSaved(book.id);
    setToast(nowSaved ? "A good story, saved for later" : "Book removed from your reading list");
  }
  async function hideFromDiscover(book: Book) {
    if (!confirm(`Hide “${book.title}” from Discover? You can restore it from the admin dashboard.`)) return;
    try {
      await api.patch(`/admin/works/${book.id}/hide`);
      setWorks((v) => v.filter((w) => w.id !== book.id));
      setSelected(null);
      setToast("Hidden from Discover");
    } catch (e) { setToast((e as Error).message); }
  }
  async function rate(book: Book, n: number) {
    if (!user) return navigate("/login");
    try {
      await api.post(`/works/${book.id}/reviews`, { rating: n });
      setUserRating((v) => ({ ...v, [book.id]: n }));
      setToast("Thank you! Your rating will appear once approved.");
    } catch (e) { setToast((e as Error).message); }
  }
  function slideTo(index: number) {
    setActive((index + books.length) % books.length);
    setRevealed(null);
    setIsRevealing(false);
  }
  function openLibrary(focusSearch = false) {
    setPanel("library");
    setQuery("");
    setGenre("All books");
    if (focusSearch) setTimeout(() => searchRef.current?.focus(), 80);
  }
  const close = () => {
    setSelected(null);
    setPanel(null);
  };
  const visibleBooks = works.filter(
    (b) =>
      (panel !== "saved" || saved.includes(b.id)) &&
      (genre === "All books" ||
        (genre === "Stories" ? b.type === "story" : genre === "Poems" ? b.type === "poem" : genre === b.genre)) &&
      `${b.title} ${b.author}`.toLowerCase().includes(query.toLowerCase()),
  );

  return (
    <div className="app">
      <header className="site-header">
        <a
          className="wordmark"
          href="#"
          onClick={(e) => {
            e.preventDefault();
            close();
            window.scrollTo({ top: 0, behavior: "smooth" });
          }}
          aria-label="Folio home"
        >
          <span className="logo-icon">
            <Icon name="book" size={23} />
          </span>
          folio<span className="logo-dot">.</span>
        </a>
        <nav aria-label="Main navigation">
          <a
            href="#discover"
            className="nav-active"
            style={{ paddingTop: 36, paddingRight: 0, paddingBottom: 0, paddingLeft: 0 }}
            onClick={close}
          >
            Discover
          </a>
          <button onClick={() => openLibrary()}>The collection</button>
          <button onClick={() => setPanel("about")}>Our story</button>
          <button onClick={() => navigate("/stories")}>Stories</button>
          <button onClick={() => navigate("/poems")}>Poems</button>
        </nav>
        <div className="header-actions">
          <button
            className="icon-button"
            aria-label="Search books"
            onClick={() => openLibrary(true)}
          >
            <Icon name="search" />
          </button>
          <Link className="text-link" to={user ? "/me" : "/login"}>
            {user ? user.name.split(" ")[0] : "Sign in"}
          </Link>
          <span className="header-divider" />
          <button
            className="reading-list"
            onClick={() => {
              setPanel("saved");
              setQuery("");
              setGenre("All books");
            }}
          >
            <Icon name="bookmark" size={17} />
            <span>My reading list</span>
            <span className="list-count">{saved.length}</span>
          </button>
        </div>
      </header>

      <main id="discover">
        <section
          className="hero"
          onPointerEnter={followCursor}
          onPointerMove={followCursor}
          onPointerLeave={() => setIsRevealing(false)}
          onPointerDown={() => setIsRevealing(false)}
          onKeyDown={(event) => {
            if (event.key === "Escape") setIsRevealing(false);
          }}
        >
          <div className="hero-grain" />
          <div
            ref={heroRevealRef}
            className={`hero-reveal ${isRevealing && !selected && !panel ? "is-revealing" : ""}`}
            aria-hidden="true"
          >
            <div className="hero-grain" />
            <div className="hidden-manuscript">
              {[0, 1, 2, 3].map((column) => (
                <div className="manuscript-column" key={column}>
                  <div className="manuscript-running-title">
                    {current?.title}
                    <span>{String(column + 1).padStart(2, "0")}</span>
                  </div>
                  <p className="manuscript-quote">“{current?.quote}”</p>
                  <p>{current?.excerpt}</p>
                  <p>{current?.excerpt}</p>
                  <p>{current?.excerpt}</p>
                  <p className="manuscript-signature">{current?.author}</p>
                </div>
              ))}
            </div>
          </div>
          <div className="hero-heading">
            <div className="eyebrow">
              <span /> A LITTLE CURIOSITY. A WHOLE NEW WORLD. <span />
            </div>
            <h1>
              Your next chapter
              <br />
              starts <em>here.</em>
              <span className="heading-spark">
                <Icon name="spark" size={32} />
              </span>
            </h1>
            <div className="hero-description">
              <p>
                Step out of the everyday. Get lost in a good book.
                <br />
                Discover stories that stay with you.
              </p>
            </div>
          </div>
          <div className="bookshelf">
            <div className="shelf-glow" />
            <div
              className="book-stage"
              role="group"
              aria-label="Bookshelf. Hover to discover a passage. Swipe or use the arrow buttons to slide. Tap a spine to reveal its cover, then tap again to open."
              onPointerDown={(e) => {
                swipeStart.current = { x: e.clientX, y: e.clientY };
                didSwipe.current = false;
              }}
              onPointerUp={(e) => {
                if (!swipeStart.current) return;
                const dx = e.clientX - swipeStart.current.x;
                const dy = e.clientY - swipeStart.current.y;
                swipeStart.current = null;
                if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) {
                  didSwipe.current = true;
                  slideTo(active + (dx < 0 ? 1 : -1));
                }
              }}
              onPointerCancel={() => {
                swipeStart.current = null;
              }}
              onClickCapture={(e) => {
                if (didSwipe.current) {
                  e.preventDefault();
                  e.stopPropagation();
                  didSwipe.current = false;
                }
              }}
              onKeyDown={(e) => {
                if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
                  e.preventDefault();
                  slideTo(active + (e.key === "ArrowRight" ? 1 : -1));
                }
              }}
            >
              {books.map((book, i) => {
                let offset = (i - active + books.length) % books.length;
                if (offset > 3) offset -= books.length;
                return (
                  <button
                    key={book.id}
                    data-shelf-book={book.id}
                    className={`shelf-book ${offset === 0 ? "is-active" : ""} ${revealed === book.id ? "is-revealed" : ""}`}
                    style={
                      {
                        "--offset": offset,
                        "--distance": Math.abs(offset),
                        "--spread": revealed !== null ? Math.sign(offset) * 64 : 0,
                        "--cover-color": book.color,
                        "--cover-ink": book.ink,
                        zIndex: 10 - Math.abs(offset),
                      } as CSSProperties
                    }
                    onClick={() => {
                      setActive(i);
                      setIsRevealing(false);
                      if (revealed === book.id) setSelected(book);
                      else setRevealed(book.id);
                    }}
                    aria-label={`${revealed === book.id ? "Open" : "Reveal the cover of"} ${book.title}`}
                    tabIndex={Math.abs(offset) > 2 ? -1 : 0}
                  >
                    <div className="book-object">
                      <BookCover book={book} />
                      <span className="book-pages" />
                      <span className="book-spine" aria-hidden="true">
                        <span className="spine-mark">F</span>
                        <span className="spine-title">{book.title}</span>
                        <span className="spine-author">{book.author}</span>
                      </span>
                    </div>
                    <span className="book-bottom" />
                  </button>
                );
              })}
            </div>
            <div className="shelf-line" />
            <div className="shelf-shadow" />
            <div className="book-hint">
              <span className="tiny-line" />
              <Icon name="book" size={15} />
              <span aria-live="polite">
                {revealed === null
                  ? "Move your cursor to uncover the story beneath."
                  : "Your next chapter? Tap the cover to step inside."}
              </span>
              <span className="tiny-line" />
            </div>
            <div className="carousel-controls">
              <button
                className="round-button previous"
                aria-label="Previous book"
                onClick={() => slideTo(active - 1)}
              >
                <Icon name="arrow" size={17} />
              </button>
              <div className="carousel-dots">
                {books.map((b, i) => (
                  <button
                    key={b.id}
                    className={active === i ? "active" : ""}
                    onClick={() => slideTo(i)}
                    aria-label={`Show ${b.title}`}
                    aria-current={active === i ? "true" : undefined}
                  />
                ))}
              </div>
              <button
                className="round-button"
                aria-label="Next book"
                onClick={() => slideTo(active + 1)}
              >
                <Icon name="arrow" size={17} />
              </button>
            </div>
          </div>
          <div className="hero-bottom">
            <div className="reader-proof">
              <div className="avatars">
                <span>JL</span>
                <span>AM</span>
                <span>SK</span>
                <span>RD</span>
              </div>
              <div>
                <Stars />
                <p>
                  A little escape for <strong>12,000+ readers</strong>
                </p>
              </div>
            </div>
            <button className="explore-link" onClick={() => openLibrary()}>
              Find your next read <Icon name="arrow" size={17} />
            </button>
            <div className="curation-note">
              <Icon name="spark" size={21} />
              <span>
                Thoughtfully curated.
                <br />
                <strong>Endlessly inspiring.</strong>
              </span>
            </div>
          </div>
        </section>

        <section className="discovery-section" id="collection">
          <div className="section-top">
            <div>
              <div className="eyebrow">GOOD STORIES FIND GOOD COMPANY</div>
              <h2>
                A book for every <em>version of you.</em>
              </h2>
            </div>
            <button onClick={() => openLibrary()} className="text-link">
              Explore the collection <Icon name="arrow" size={18} />
            </button>
          </div>
          <div className="discovery-grid">
            <button
              className="discovery-card"
              onClick={() => {
                openLibrary();
                setGenre("Classics");
              }}
            >
              <span className="category-icon">
                <Icon name="book" size={24} />
              </span>
              <div>
                <h3>The timeless ones</h3>
                <p>Old souls. Unforgettable stories.</p>
              </div>
              <Icon name="arrow" size={19} />
            </button>
            <button
              className="discovery-card"
              onClick={() => {
                openLibrary();
                setGenre("Romance");
              }}
            >
              <span className="category-icon flower-icon">
                <svg
                  width="27"
                  height="27"
                  viewBox="0 0 30 30"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1"
                >
                  {[0, 60, 120, 180, 240, 300].map((r) => (
                    <ellipse
                      key={r}
                      cx="15"
                      cy="9"
                      rx="3.5"
                      ry="7"
                      transform={`rotate(${r} 15 15)`}
                    />
                  ))}
                  <circle cx="15" cy="15" r="3" fill="#eff0e6" />
                </svg>
              </span>
              <div>
                <h3>A little romance</h3>
                <p>For the heart, in all its chapters.</p>
              </div>
              <Icon name="arrow" size={19} />
            </button>
            <button
              className="discovery-card"
              onClick={() => {
                openLibrary();
                setGenre("Nature");
              }}
            >
              <span className="category-icon">
                <svg
                  viewBox="0 0 24 24"
                  width="25"
                  height="25"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.2"
                >
                  <path d="M5 20C5 8 13 3 21 3c0 9-3 17-12 14M3 22 17 8M8 13l6 1m-3-4 1-4" />
                </svg>
              </span>
              <div>
                <h3>Room to wander</h3>
                <p>Slow down. Let your mind roam.</p>
              </div>
              <Icon name="arrow" size={19} />
            </button>
          </div>
        </section>
        <WorkSections works={works} />
        <section className="quote-section">
          <Icon name="spark" size={24} />
          <blockquote>“A reader lives a thousand lives before he dies.”</blockquote>
          <p>GEORGE R. R. MARTIN</p>
          <button onClick={() => setSelected(works[Math.floor(Math.random() * works.length)] ?? null)}>
            Let a story find you <Icon name="arrow" size={16} />
          </button>
        </section>
      </main>
      <footer>
        <a href="#" className="wordmark">
          folio<span className="logo-dot">.</span>
        </a>
        <p>A quieter corner of the internet. A world between the covers.</p>
        <span>Made for the love of reading.</span>
      </footer>

      {(selected || panel) && (
        <div className="modal-backdrop" onClick={close}>
          <div
            className={`modal ${selected ? "book-modal" : ""}`}
            role="dialog"
            aria-modal="true"
            aria-label={
              selected ? selected.title : panel === "about" ? "Our story" : "Book collection"
            }
            tabIndex={-1}
            ref={modalRef}
            onClick={(e) => e.stopPropagation()}
          >
            <button className="modal-close icon-button" aria-label="Close" onClick={close}>
              <Icon name="close" size={22} />
            </button>
            {selected ? (
              <>
                <aside
                  className="book-detail-aside"
                  style={{ "--detail-color": selected.color } as CSSProperties}
                >
                  <BookCover book={selected} />
                  <div className="detail-rating">
                    <Stars />
                    <strong>{selected.rating}</strong>
                    <span>({selected.count} readers)</span>
                  </div>
                  <button
                    className={`save-button ${saved.includes(selected.id) ? "is-saved" : ""}`}
                    onClick={() => toggleSave(selected)}
                  >
                    <Icon name="bookmark" size={16} />
                    {saved.includes(selected.id) ? "On your reading list" : "Save for a slower day"}
                  </button>
                  <span className="edition-note">A FOLIO {selected.type.toUpperCase()}{selected.year ? ` · ${selected.year}` : ""}</span>
                </aside>
                <div className="book-detail-content">
                  <div className="eyebrow">
                    {selected.genre} <span className="inline-dot" /> A PEEK BETWEEN THE PAGES
                  </div>
                  <h2>{selected.title}</h2>
                  <p className="detail-author">by {selected.author}</p>
                  <div className="excerpt">
                    <span className="excerpt-label">A passage to get lost in</span>
                    <p>{selected.excerpt}</p>
                    <span className="excerpt-end">◆</span>
                  </div>
                  <div className="reader-review">
                    <div className="review-heading">
                      <h3>Between readers</h3>
                      <span>Community voices</span>
                    </div>
                    <div className="review-person">
                      <span className="review-avatar">{(topReview?.user.name ?? "F").slice(0, 1)}</span>
                      <div>
                        <strong>{topReview?.user.name ?? "Folio readers"}</strong>
                        <Stars />
                      </div>
                      <span className="review-badge">Folio reader</span>
                    </div>
                    <p>{topReview?.text ? `“${topReview.text}”` : "No reader notes yet. Be the first to share one."}</p>
                  </div>
                  <div className="your-rating">
                    <span>
                      {userRating[selected.id]
                        ? "Your chapter in this story. Thank you!"
                        : "Read it? Leave a little stardust."}
                    </span>
                    <div>
                      {[1, 2, 3, 4, 5].map((n) => (
                        <button
                          key={n}
                          className={(userRating[selected.id] || 0) >= n ? "rated" : ""}
                          aria-label={`Rate ${n} out of 5 stars`}
                          onClick={() => rate(selected, n)}
                        >
                          <Icon name="star" size={21} />
                        </button>
                      ))}
                    </div>
                  </div>
                  <p className="sample-note">
                    <Link to={`/works/${selected.id}`} onClick={close}>
                      {selected.type === "book" ? "Open the full page" : "Read it in full"} →
                    </Link>
                    {user?.role === "admin" && (
                      <>
                        {" · "}
                        <button className="text-link" onClick={() => hideFromDiscover(selected)}>
                          Hide from Discover
                        </button>
                      </>
                    )}
                  </p>
                </div>
              </>
            ) : panel === "about" ? (
              <div className="about-content">
                <span className="about-mark">
                  <Icon name="book" size={35} />
                </span>
                <div className="eyebrow">A QUIETER CORNER OF THE INTERNET</div>
                <h2>
                  Life moves fast.
                  <br />
                  <em>Good stories don’t.</em>
                </h2>
                <p>
                  Folio is a little place to pause. To stumble upon an old favorite, meet a new
                  character, or find a sentence that feels like it was written just for you.
                </p>
                <p>
                  Our collection brings together enduring, public-domain books, chosen for their
                  ability to open a window onto another world. No rush. No endless feed. Just you
                  and your next chapter.
                </p>
                <button className="primary-button" onClick={() => openLibrary()}>
                  Find your next chapter <Icon name="arrow" size={17} />
                </button>
                <span className="about-footnote">THOUGHTFULLY CURATED. ENDLESSLY INSPIRING.</span>
              </div>
            ) : (
              <div className="library-content">
                <div className="eyebrow">YOUR NEXT CHAPTER</div>
                <h2>{panel === "saved" ? "Saved for a slower day." : "The collection."}</h2>
                <p className="library-intro">
                  {panel === "saved"
                    ? "A little shelf of stories you want to come back to."
                    : "Familiar favorites. Unexpected discoveries. Find a world to get lost in."}
                </p>
                <div className="library-search">
                  <Icon name="search" size={19} />
                  <input
                    ref={searchRef}
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Find a book or an author…"
                    aria-label="Find a book or an author"
                  />
                  {query && (
                    <button
                      className="icon-button"
                      aria-label="Clear search"
                      onClick={() => setQuery("")}
                    >
                      <Icon name="close" size={16} />
                    </button>
                  )}
                </div>
                <div className="genre-filters">
                  {["All books", ...genres, "Stories", "Poems"].map((g) => (
                    <button
                      key={g}
                      className={genre === g ? "selected" : ""}
                      onClick={() => setGenre(g)}
                    >
                      {g}
                    </button>
                  ))}
                </div>
                <div className="library-grid">
                  {visibleBooks.map((book) => (
                    <div className="library-book" key={book.id}>
                      <button
                        className="library-cover-button"
                        onClick={() => setSelected(book)}
                        aria-label={`Read an excerpt of ${book.title}`}
                      >
                        <BookCover book={book} small />
                      </button>
                      <div className="library-book-info">
                        <button onClick={() => setSelected(book)}>
                          <h3>{book.title}</h3>
                        </button>
                        <button
                          className={`icon-button ${saved.includes(book.id) ? "saved-icon" : ""}`}
                          aria-label={`${saved.includes(book.id) ? "Unsave" : "Save"} ${book.title}`}
                          onClick={() => toggleSave(book)}
                        >
                          <Icon name="bookmark" size={17} />
                        </button>
                      </div>
                      <p>{book.author}</p>
                      <span className="library-rating">
                        <Icon name="star" size={12} /> {book.rating}
                        <span> · {book.genre}</span>
                      </span>
                    </div>
                  ))}
                </div>
                {visibleBooks.length === 0 && (
                  <div className="empty-state">
                    <Icon name="book" size={35} />
                    <h3>
                      {panel === "saved" && !query
                        ? "Your next favorite is waiting."
                        : "No stories on this shelf just yet."}
                    </h3>
                    <p>
                      {panel === "saved"
                        ? "Save a book from the collection and find it here."
                        : "Try another title, author, or category."}
                    </p>
                    <button className="primary-button" onClick={() => openLibrary()}>
                      Browse all books <Icon name="arrow" size={16} />
                    </button>
                  </div>
                )}
                <p className="collection-note">
                  {visibleBooks.length} {visibleBooks.length === 1 ? "story" : "stories"} to get
                  lost in · More chapters to come
                </p>
              </div>
            )}
          </div>
        </div>
      )}
      {toast && (
        <div role="status" className="toast">
          <Icon name="bookmark" size={16} />
          {toast}
        </div>
      )}
    </div>
  );
}
