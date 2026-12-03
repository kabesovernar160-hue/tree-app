/** Грядка под деревом. Ширина — по контейнеру. */
export function SoilPatch({ empty = false }: { empty?: boolean }) {
  return (
    <svg viewBox="0 0 160 44" style={{ width: '100%', display: 'block', overflow: 'visible' }} aria-hidden>
      <ellipse cx="80" cy="26" rx="74" ry="17" fill="rgba(40,60,20,.18)" />
      <ellipse cx="80" cy="22" rx="70" ry="16" fill="var(--soil-dark)" />
      <ellipse cx="80" cy="19" rx="64" ry="12.5" fill="var(--soil)" />
      {empty ? (
        <g stroke="var(--soil-dark)" strokeWidth="2.4" strokeLinecap="round" fill="none" opacity="0.7">
          <path d="M34 17 Q80 12 126 17" /><path d="M30 23 Q80 18 130 23" />
        </g>
      ) : (
        <>
          <ellipse cx="62" cy="15" rx="18" ry="4" fill="#fff" opacity="0.12" />
          <circle cx="40" cy="20" r="2.5" fill="var(--soil-dark)" />
          <circle cx="118" cy="22" r="2" fill="var(--soil-dark)" />
          <circle cx="104" cy="15" r="1.6" fill="#d9b08a" />
        </>
      )}
      {/* травинки по краю */}
      {[[14, 22], [24, 30], [142, 24], [134, 31]].map(([x, y], i) => (
        <path key={i} d={`M${x} ${y} q-2 -8 -5 -11 M${x} ${y} q1 -9 3 -12 M${x} ${y} q3 -6 7 -8`} stroke="var(--grass-dark)" strokeWidth="2.2" strokeLinecap="round" fill="none" />
      ))}
    </svg>
  );
}
