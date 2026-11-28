export default function Logo({ size = 44 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      role="img"
      aria-label="Grab & Go logo"
      className="shrink-0 drop-shadow-[2px_2px_0_#1C1410]"
    >
      {/* cream rounded tile */}
      <rect x="2" y="2" width="60" height="60" rx="14" fill="#FFFBF4" stroke="#1C1410" strokeWidth="3" />
      {/* charcoal takeaway bag (behind, right) */}
      <path d="M36 18 L52 18 L55 50 L33 50 Z" fill="#1C1410" />
      <path d="M38 18 C38 12 50 12 50 18" fill="none" stroke="#1C1410" strokeWidth="3.5" />
      <path d="M40 28 L48 28" stroke="#FFFBF4" strokeWidth="3" strokeLinecap="round" />
      {/* orange coffee cup (front, left) */}
      <path d="M12 24 L30 24 L27.5 50 L14.5 50 Z" fill="#E85D1A" />
      <rect x="10.5" y="19" width="21" height="5.5" rx="2.5" fill="#1C1410" />
      {/* sleeve with go chevron */}
      <path d="M13.2 33 L28.8 33 L27.9 42 L14.1 42 Z" fill="#FFFBF4" />
      <path d="M18 35.2 L23 37.5 L18 39.8" fill="none" stroke="#E85D1A" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
