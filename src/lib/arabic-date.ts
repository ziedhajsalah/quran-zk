// UTC keeps the text identical on the server and in every browser timezone.
const dateFormatter = new Intl.DateTimeFormat('ar', {
  dateStyle: 'medium',
  timeZone: 'UTC',
})

/** Format a millisecond timestamp as an Arabic UTC calendar date. */
export function formatArabicDate(timestamp: number): string {
  return dateFormatter.format(timestamp)
}
