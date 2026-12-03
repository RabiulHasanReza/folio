export function Icon({ name, size = 20, ...props }: { name: string; size?: number; className?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      {name === "book" ? (
        <>
          <path d="M12 5C8 2 3 4 3 4v15s5-2 9 1c4-3 9-1 9-1V4s-5-2-9 1Z" />
          <path d="M12 5v15" />
        </>
      ) : name === "search" ? (
        <>
          <circle cx="10.5" cy="10.5" r="6.5" />
          <path d="m16 16 5 5" />
        </>
      ) : name === "bookmark" ? (
        <path d="M6 3h12v18l-6-4-6 4V3Z" />
      ) : name === "arrow" ? (
        <>
          <path d="M4 12h16m-6-6 6 6-6 6" />
        </>
      ) : name === "close" ? (
        <path d="m6 6 12 12M6 18 18 6" />
      ) : name === "chevron" ? (
        <path d="m9 5 7 7-7 7" />
      ) : name === "star" ? (
        <path
          d="m12 2 3 6.1 6.7 1-4.9 4.7 1.2 6.7-6-3.2-6 3.2 1.2-6.7-4.9-4.7 6.7-1L12 2Z"
          fill="currentColor"
          strokeWidth=".5"
        />
      ) : (
        <>
          <path d="M12 3v18M3 12h18m-15-6 12 12M6 18 18 6" />
          <circle cx="12" cy="12" r="4" />
        </>
      )}
    </svg>
  );
}

