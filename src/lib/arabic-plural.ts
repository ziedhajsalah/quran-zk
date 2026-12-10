const pluralRules = new Intl.PluralRules('ar')
const numberFormatter = new Intl.NumberFormat('ar')

/**
 * The wording of one counted phrase in each Arabic plural category.
 * `few` (3–10, 103–110, …) takes the plural noun; `many` (11–99, …) and
 * `other` (100, 1000, …) take the singular, so one form covers both.
 */
export type ArabicCountForms = {
  zero: string
  one: string
  two: string
  few: (count: string) => string
  many: (count: string) => string
}

export function formatArabicCount(
  count: number,
  forms: ArabicCountForms,
): string {
  const formatted = numberFormatter.format(count)
  switch (pluralRules.select(count)) {
    case 'zero':
      return forms.zero
    case 'one':
      return forms.one
    case 'two':
      return forms.two
    case 'few':
      return forms.few(formatted)
    default:
      return forms.many(formatted)
  }
}

export const openMemorizationCount: ArabicCountForms = {
  zero: 'لا واجبات حفظ مفتوحة',
  one: 'واجب حفظ مفتوح',
  two: 'واجبا حفظ مفتوحان',
  few: (n) => `${n} واجبات حفظ مفتوحة`,
  many: (n) => `${n} واجب حفظ مفتوح`,
}
export const openReviewCount: ArabicCountForms = {
  zero: 'لا مراجعات مفتوحة',
  one: 'مراجعة مفتوحة',
  two: 'مراجعتان مفتوحتان',
  few: (n) => `${n} مراجعات مفتوحة`,
  many: (n) => `${n} مراجعة مفتوحة`,
}
export const overdueReviewCount: ArabicCountForms = {
  zero: 'لا مراجعات متأخرة',
  one: 'مراجعة متأخرة',
  two: 'مراجعتان متأخرتان',
  few: (n) => `${n} مراجعات متأخرة`,
  many: (n) => `${n} مراجعة متأخرة`,
}
export const overdueMemorizationCount: ArabicCountForms = {
  zero: 'لا واجبات حفظ متأخرة',
  one: 'واجب حفظ متأخر',
  two: 'واجبا حفظ متأخران',
  few: (n) => `${n} واجبات حفظ متأخرة`,
  many: (n) => `${n} واجب حفظ متأخر`,
}
export const surahsNeedingReviewCount: ArabicCountForms = {
  zero: 'لا سور تحتاج مراجعة',
  one: 'سورة تحتاج مراجعة',
  two: 'سورتان تحتاجان مراجعة',
  few: (n) => `${n} سور تحتاج مراجعة`,
  many: (n) => `${n} سورة تحتاج مراجعة`,
}
export const minuteCount: ArabicCountForms = {
  zero: 'أقل من دقيقة',
  one: 'دقيقة واحدة',
  two: 'دقيقتين',
  few: (n) => `${n} دقائق`,
  many: (n) => `${n} دقيقة`,
}
