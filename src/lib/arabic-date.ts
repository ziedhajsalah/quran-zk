// Deadlines and history are stored as UTC calendar days and instants, so every
// screen formats them in UTC with the same long Arabic style ("9 ديسمبر 2026").
export const arabicDate = new Intl.DateTimeFormat('ar', {
  dateStyle: 'long',
  timeZone: 'UTC',
})
export const arabicDateTime = new Intl.DateTimeFormat('ar', {
  dateStyle: 'long',
  timeStyle: 'short',
  timeZone: 'UTC',
})
