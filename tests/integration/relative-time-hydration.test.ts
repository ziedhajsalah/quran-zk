import { createElement } from 'react'
import { renderToString } from 'react-dom/server'
import { MantineProvider } from '@mantine/core'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { ReactElement } from 'react'
import { StudentNoteCard } from '~/components/staff/StudentNoteCard'
import { SurahGradeRow } from '~/components/surahs/SurahGradeRow'
import { SurahReviewRow } from '~/components/surahs/SurahReviewRow'
import { getSurah } from '~/data/surahs'
import { formatArabicDate } from '~/lib/arabic-date'
import { formatArabicRelative } from '~/lib/arabic-time'

const DAY = 86_400_000
const recordedAt = Date.UTC(2026, 10, 10, 9, 15)
const dueAt = Date.UTC(2026, 10, 20)

afterEach(() => {
  vi.useRealTimers()
})

// The hydration render uses the same server snapshot, so markup that does
// not depend on the clock here cannot mismatch in the browser.
function renderOnServerAt(now: number, element: ReactElement) {
  vi.setSystemTime(now)
  return renderToString(createElement(MantineProvider, null, element))
}

function expectClockIndependentServerHtml(element: ReactElement) {
  const justRecorded = renderOnServerAt(recordedAt, element)
  const monthsLater = renderOnServerAt(recordedAt + 40 * DAY, element)
  expect(monthsLater).toBe(justRecorded)
  return justRecorded
}

describe('relative-time text is hydration safe', () => {
  it('formats relative to the supplied time, not the system clock', () => {
    vi.setSystemTime(recordedAt + 400 * DAY)
    const relative = new Intl.RelativeTimeFormat('ar', { numeric: 'auto' })
    expect(formatArabicRelative(recordedAt, recordedAt + 3 * DAY)).toBe(
      relative.format(-3, 'day'),
    )
    expect(formatArabicRelative(recordedAt, recordedAt + 30_000)).toBe('الآن')
  })

  it('renders review rows with the assignment date and no overdue state', () => {
    const html = expectClockIndependentServerHtml(
      createElement(SurahReviewRow, {
        surah: getSurah(2),
        assignedAt: recordedAt,
        dueAt,
      }),
    )
    expect(html).toContain(`أُسند في ${formatArabicDate(recordedAt)}`)
    expect(html).not.toContain('تأخر')
  })

  it('renders grade rows with the assessment date', () => {
    const html = expectClockIndependentServerHtml(
      createElement(SurahGradeRow, {
        surah: getSurah(2),
        grade: 'good',
        updatedAt: recordedAt,
      }),
    )
    expect(html).toContain(`آخر تقييم في ${formatArabicDate(recordedAt)}`)
  })

  it('renders note cards with the creation date', () => {
    const html = expectClockIndependentServerHtml(
      createElement(StudentNoteCard, {
        authorDisplayName: 'معلم',
        createdAt: recordedAt,
        editedAt: null,
        body: 'ملاحظة',
        isAuthor: false,
      }),
    )
    expect(html).toContain(formatArabicDate(recordedAt))
  })
})
