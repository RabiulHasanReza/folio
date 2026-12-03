import type { CSSProperties } from "react";
import { Icon } from "./Icon";
import type { Book } from "../lib/types";

export function CoverArt({ type }: { type: string }) {
  if (type === "deco")
    return (
      <svg
        className="cover-art deco"
        viewBox="0 0 200 230"
        fill="none"
        stroke="currentColor"
        strokeWidth=".8"
      >
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <g key={i}>
            <path
              d={`M${15 + i * 10} 220 V${65 + i * 12} L100 ${10 + i * 15} L${185 - i * 10} ${65 + i * 12} V220`}
            />
            <path
              d={`M${15 + i * 10} 10 V${40 + i * 9} L100 ${100 + i * 12} L${185 - i * 10} ${40 + i * 9} V10`}
            />
          </g>
        ))}
        <path d="m100 122 20 35-20 35-20-35Z" fill="currentColor" />
        <path d="M0 224h200" />
      </svg>
    );
  if (type === "wonder")
    return (
      <svg className="cover-art" viewBox="0 0 200 230" fill="none" stroke="currentColor">
        <ellipse cx="100" cy="119" rx="65" ry="86" />
        <ellipse cx="100" cy="119" rx="58" ry="79" />
        <path d="M65 155c-7-46 14-71 35-73 25-2 44 31 35 73M87 85l-9-44c12-7 22 26 22 40m8 1 13-42c12 1 6 31-2 47M82 151l-13 18h65l-15-19M91 119h1m22 0h1m-15 11 5 4 5-4" />
        <path d="m45 33 4 9 10 2-8 6 1 10-7-6-9 5 3-10-7-7 10-1Zm114 139 4 9 10 2-8 6 1 10-7-6-9 5 3-10-7-7 10-1Z" />
      </svg>
    );
  return (
    <svg
      className={`cover-art ${type}`}
      viewBox="0 0 200 230"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.1"
    >
      <path d="M100 222C97 170 107 111 100 20M100 183C67 172 45 144 34 117m66 37c31-8 50-35 66-63M100 115C76 107 56 79 50 50m51 41c21-5 35-23 46-47" />
      {[
        [39, 129, -40],
        [55, 151, -55],
        [77, 173, -60],
        [151, 111, 45],
        [133, 139, 50],
        [61, 70, -40],
        [78, 94, -45],
        [135, 65, 40],
        [114, 89, 40],
        [101, 39, 0],
      ].map(([x, y, r], i) => (
        <g key={i} transform={`translate(${x} ${y}) rotate(${r})`}>
          <path d="M0 0C-24-10-14-35 0-38 14-28 20-9 0 0Z" fill="currentColor" fillOpacity=".65" />
          <path d="M0 0v-29" stroke="var(--cover-color)" />
        </g>
      ))}
      {type === "bloom" &&
        [
          [47, 46],
          [158, 86],
          [99, 22],
        ].map(([x, y], i) => (
          <g key={i} transform={`translate(${x} ${y})`}>
            {[0, 60, 120, 180, 240, 300].map((r) => (
              <ellipse
                key={r}
                rx="5"
                ry="12"
                cy="-9"
                transform={`rotate(${r})`}
                fill="currentColor"
              />
            ))}
            <circle r="4" fill="var(--cover-color)" />
          </g>
        ))}
      <path d="M35 222h130" />
    </svg>
  );
}

// Same cover markup and classes as the original design. When an admin has uploaded a
// cover image it fills the cover; works without one keep the original generated look.
export function BookCover({ book, small = false }: { book: Book; small?: boolean }) {
  return (
    <div
      className={`book-cover ${small ? "small-cover" : ""} cover-${book.art} ${book.coverUrl ? "has-image" : ""}`}
      style={{ "--cover-color": book.color, "--cover-ink": book.ink } as CSSProperties}
    >
      {book.coverUrl ? (
        <img className="cover-img" src={book.coverUrl} alt={`Cover of ${book.title}`} loading="lazy" />
      ) : (
        <>
          <div className="cover-border" />
          <span className="cover-edition">THE FOLIO CLASSICS</span>
          <h3>{book.title}</h3>
          <CoverArt type={book.art} />
          <span className="cover-author">{book.author}</span>
          <span className="cover-publisher">F</span>
        </>
      )}
    </div>
  );
}

export function Stars() {
  return (
    <span className="stars" aria-label="5 stars">
      {[0, 1, 2, 3, 4].map((i) => (
        <Icon name="star" size={12} key={i} />
      ))}
    </span>
  );
}

