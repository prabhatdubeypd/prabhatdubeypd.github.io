/** The round machine door that runs through this design. Whatever is inside sits behind the glass. */
export default function Door({ children, tone, className = "" }) {
  return (
    <span className={`sl-door ${className}`} style={tone ? { "--tone": tone } : undefined}>
      <span className="sl-door-in">{children}</span>
      <i className="sl-door-glass" aria-hidden="true" />
    </span>
  );
}

/** The turning drum: three fins, one of them lit. */
export const Drum = () => (
  <svg className="sl-drum" viewBox="0 0 100 100" aria-hidden="true">
    <circle cx="50" cy="50" r="50" fill="#0e0c0d" />
    {[0, 72, 144, 216, 288].map((a, i) => (
      <path key={a} d="M50 40C62 34 78 32 90 40" transform={`rotate(${a} 50 50)`} fill="none" stroke={i ? "#6b6266" : "var(--tone, #f2c230)"} strokeWidth="7" strokeLinecap="round" />
    ))}
  </svg>
);
