const circumference = 2 * Math.PI * 50;

export default function ProgressArc({ elapsed, total }) {
  const ratio = total > 0 ? Math.min(elapsed / total, 1) : 0;
  const offset = circumference * (1 - ratio);

  return (
    <svg width="120" height="120" viewBox="0 0 120 120">
      <circle
        cx="60"
        cy="60"
        r="50"
        fill="none"
        stroke="rgba(255,255,255,0.25)"
        strokeWidth="8"
      />
      <circle
        cx="60"
        cy="60"
        r="50"
        fill="none"
        stroke="rgba(255,255,255,0.85)"
        strokeWidth="8"
        strokeLinecap="round"
        strokeDasharray={circumference}
        strokeDashoffset={offset}
        transform="rotate(-90 60 60)"
        style={{ transition: 'stroke-dashoffset 0.3s ease' }}
      />
    </svg>
  );
}
