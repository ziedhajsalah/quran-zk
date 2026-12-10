const relativeFormatter = new Intl.RelativeTimeFormat('ar', { numeric: 'auto' })

const UNITS: ReadonlyArray<readonly [Intl.RelativeTimeFormatUnit, number]> = [
  ['day', 1000 * 60 * 60 * 24],
  ['hour', 1000 * 60 * 60],
  ['minute', 1000 * 60],
]

/**
 * Format a millisecond timestamp relative to `now` as an Arabic relative-time
 * string (e.g. "قبل ٣ أيام", "غدًا", "الآن"). Uses `Intl.RelativeTimeFormat`
 * with `numeric: 'auto'` for natural phrasing.
 *
 * `now` is an argument so that rendering never reads the clock on its own:
 * components get it from `useClientNow`, which is `null` until hydration.
 *
 * @param fallback Returned when the diff is below one minute. Defaults
 *   to `'الآن'` (now).
 */
export function formatArabicRelative(
  timestamp: number,
  now: number,
  fallback: string = 'الآن',
): string {
  const diffMs = timestamp - now
  for (const [unit, divisor] of UNITS) {
    const diff = Math.round(diffMs / divisor)
    if (Math.abs(diff) >= 1) {
      return relativeFormatter.format(diff, unit)
    }
  }
  return fallback
}
