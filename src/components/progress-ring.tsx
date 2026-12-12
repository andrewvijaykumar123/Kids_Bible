export function ProgressRing({ value }: { value: number }) {
  const radius = 27;
  const circumference = 2 * Math.PI * radius;
  return (
    <div className="progress-ring" aria-label={`${value}% of stories explored`}>
      <svg viewBox="0 0 64 64" aria-hidden="true">
        <circle cx="32" cy="32" r={radius} className="progress-track" />
        <circle
          cx="32"
          cy="32"
          r={radius}
          className="progress-value"
          strokeDasharray={circumference}
          strokeDashoffset={circumference - (value / 100) * circumference}
        />
      </svg>
      <span>{value}%</span>
    </div>
  );
}
