interface ScoreRingProps {
  correct: number;
  total: number;
  size?: number;
}

const RADIUS = 42;
const LENGTH = 2 * Math.PI * RADIUS;

/** 맞힌 비율을 채운 고리. 가운데에 맞힌 수를 적는다 */
export function ScoreRing({ correct, total, size = 72 }: ScoreRingProps) {
  const rate = total > 0 ? correct / total : 0;

  return (
    <div className="relative shrink-0" style={{ width: size, height: size }} role="img" aria-label={`${total}문제 중 ${correct}개 정답`}>
      <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90" fill="none" strokeWidth="11" aria-hidden="true">
        <circle cx="50" cy="50" r={RADIUS} className="stroke-brand-soft" />
        {rate > 0 && (
          <circle
            cx="50"
            cy="50"
            r={RADIUS}
            className="stroke-primary"
            strokeLinecap="round"
            strokeDasharray={`${rate * LENGTH} ${LENGTH}`}
          />
        )}
      </svg>
      <span
        className="absolute inset-0 flex items-center justify-center font-bold tracking-tight text-text tabular-nums"
        style={{ fontSize: size * 0.32 }}
      >
        {correct}
      </span>
    </div>
  );
}
