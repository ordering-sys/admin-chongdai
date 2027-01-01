/** Chongdai's linked rings, large and still behind every page: what the glass panels blur. */
export function Backdrop() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 1440 1000"
      preserveAspectRatio="xMidYMid slice"
      fill="none"
      strokeWidth="74"
      className="pointer-events-none fixed inset-0 -z-10 size-full"
    >
      <circle cx="1010" cy="330" r="330" stroke="var(--ring-gold)" />
      <circle cx="620" cy="330" r="330" stroke="var(--ring-green)" />
      <circle cx="60" cy="930" r="280" stroke="var(--ring-gold)" />
      <circle cx="1350" cy="960" r="250" stroke="var(--ring-green)" />
    </svg>
  );
}
