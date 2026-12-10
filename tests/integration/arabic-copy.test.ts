import { describe, expect, it } from 'vitest'
import {
  formatArabicCount,
  openMemorizationCount,
  overdueReviewCount,
  surahsNeedingReviewCount,
} from '../../src/lib/arabic-plural'
import {
  signInErrorMessage,
  signInErrorMessages,
} from '../../src/lib/auth-errors'

const n = (value: number) => new Intl.NumberFormat('ar').format(value)

describe('Arabic counted phrases', () => {
  it('uses the dual, plural and singular forms by count', () => {
    expect(formatArabicCount(0, openMemorizationCount)).toBe(
      'لا واجبات حفظ مفتوحة',
    )
    expect(formatArabicCount(1, openMemorizationCount)).toBe('واجب حفظ مفتوح')
    expect(formatArabicCount(2, openMemorizationCount)).toBe(
      'واجبا حفظ مفتوحان',
    )
    expect(formatArabicCount(3, overdueReviewCount)).toBe(
      `${n(3)} مراجعات متأخرة`,
    )
    expect(formatArabicCount(10, overdueReviewCount)).toBe(
      `${n(10)} مراجعات متأخرة`,
    )
    expect(formatArabicCount(11, surahsNeedingReviewCount)).toBe(
      `${n(11)} سورة تحتاج مراجعة`,
    )
    expect(formatArabicCount(100, surahsNeedingReviewCount)).toBe(
      `${n(100)} سورة تحتاج مراجعة`,
    )
    expect(formatArabicCount(103, overdueReviewCount)).toBe(
      `${n(103)} مراجعات متأخرة`,
    )
  })
})

describe('sign-in error messages', () => {
  it('maps Better Auth codes and statuses to Arabic', () => {
    expect(
      signInErrorMessage({ code: 'INVALID_USERNAME_OR_PASSWORD', status: 401 }),
    ).toBe(signInErrorMessages.invalidCredentials)
    expect(
      signInErrorMessage({ code: 'INVALID_EMAIL_OR_PASSWORD', status: 401 }),
    ).toBe(signInErrorMessages.invalidCredentials)
    expect(
      signInErrorMessage({ code: 'USERNAME_TOO_SHORT', status: 422 }),
    ).toBe(signInErrorMessages.invalidCredentials)
    expect(signInErrorMessage({ code: 'BANNED_USER', status: 403 })).toBe(
      signInErrorMessages.disabled,
    )
    expect(
      signInErrorMessage({
        status: 429,
        message: 'Too many requests. Please try again later.',
      }),
    ).toBe(signInErrorMessages.tooManyAttempts)
    expect(signInErrorMessage({ code: 'INVALID_ORIGIN', status: 403 })).toBe(
      signInErrorMessages.forbidden,
    )
    expect(
      signInErrorMessage({ status: 500, message: 'Internal Server Error' }),
    ).toBe(signInErrorMessages.generic)
    expect(signInErrorMessage(null)).toBe(signInErrorMessages.generic)
  })
})
