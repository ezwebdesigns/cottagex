import { useId } from 'react';

type Props = { rating: number; size?: number };

const SHARP_STAR_POINTS =
  '12,1.2 15.09,8.26 22.8,9.12 17.02,14.22 18.67,21.8 12,17.9 5.33,21.8 6.98,14.22 1.2,9.12 8.91,8.26';

export default function StarRating({ rating, size = 12 }: Props) {
  const full = Math.floor(rating);
  const hasHalf = rating % 1 > 0;
  const empty = Math.max(0, 5 - full - (hasHalf ? 1 : 0));
  const key = useId().replace(/:/g, '');

  return (
    <div className="flex items-center gap-0.5">
      {Array.from({ length: full }).map((_, i) => (
        <svg
          key={`${key}-f${i}`}
          width={size}
          height={size}
          viewBox="0 0 24 24"
          fill="#fbbf24"
          aria-hidden="true"
          xmlns="http://www.w3.org/2000/svg"
        >
          <polygon points={SHARP_STAR_POINTS} />
        </svg>
      ))}
      {hasHalf && (
        <svg
          width={size}
          height={size}
          viewBox="0 0 24 24"
          aria-hidden="true"
          xmlns="http://www.w3.org/2000/svg"
        >
          <defs>
            <linearGradient id={`${key}-half`}>
              <stop offset="50%" stopColor="#fbbf24" />
              <stop offset="50%" stopColor="#e2e8f0" />
            </linearGradient>
          </defs>
          <polygon points={SHARP_STAR_POINTS} fill={`url(#${key}-half)`} />
        </svg>
      )}
      {Array.from({ length: empty }).map((_, i) => (
        <svg
          key={`${key}-e${i}`}
          width={size}
          height={size}
          viewBox="0 0 24 24"
          fill="#e2e8f0"
          aria-hidden="true"
          xmlns="http://www.w3.org/2000/svg"
        >
          <polygon points={SHARP_STAR_POINTS} />
        </svg>
      ))}
    </div>
  );
}
