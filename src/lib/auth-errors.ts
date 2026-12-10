// Better Auth returns English messages; the app shows Arabic ones
// chosen from the error code or status instead.
export type AuthError = {
  code?: string
  status?: number
  message?: string
}

export const signInErrorMessages = {
  invalidCredentials:
    'اسم المستخدم أو البريد الإلكتروني أو كلمة المرور غير صحيحة.',
  disabled: 'هذا الحساب غير مفعّل. تواصل مع الإدارة.',
  tooManyAttempts: 'محاولات كثيرة. انتظر قليلًا ثم حاول مرة أخرى.',
  forbidden: 'تعذر التحقق من مصدر الطلب. أعد تحميل الصفحة ثم حاول مجددًا.',
  generic: 'فشل تسجيل الدخول. تحقق من البيانات.',
  network: 'تعذر الاتصال بالخادم. تحقق من الاتصال ثم حاول مرة أخرى.',
} as const

// Invalid identifier formats get the same answer as wrong passwords, so the
// form does not reveal which part was wrong.
const invalidCredentialCodes = new Set([
  'INVALID_USERNAME_OR_PASSWORD',
  'INVALID_EMAIL_OR_PASSWORD',
  'INVALID_USERNAME',
  'USERNAME_TOO_SHORT',
  'USERNAME_TOO_LONG',
  'INVALID_EMAIL',
  'INVALID_PASSWORD',
  'CREDENTIAL_ACCOUNT_NOT_FOUND',
  'USER_NOT_FOUND',
])

export function signInErrorMessage(error: AuthError | null | undefined) {
  if (!error) return signInErrorMessages.generic
  if (error.status === 429) return signInErrorMessages.tooManyAttempts
  if (error.code === 'BANNED_USER') return signInErrorMessages.disabled
  if (error.code === 'INVALID_ORIGIN' || error.status === 403)
    return signInErrorMessages.forbidden
  if (
    (error.code && invalidCredentialCodes.has(error.code)) ||
    error.status === 401
  )
    return signInErrorMessages.invalidCredentials
  return signInErrorMessages.generic
}

export const changePasswordErrorMessages = {
  wrongCurrentPassword: 'كلمة المرور الحالية غير صحيحة.',
  tooShort: 'كلمة المرور الجديدة يجب ألا تقل عن 8 أحرف.',
  tooLong: 'كلمة المرور الجديدة طويلة جدًا.',
  tooManyAttempts: signInErrorMessages.tooManyAttempts,
  generic: 'تعذر تغيير كلمة المرور. حاول مرة أخرى.',
} as const

export function changePasswordErrorMessage(
  error: AuthError | null | undefined,
) {
  if (error?.status === 429) return changePasswordErrorMessages.tooManyAttempts
  switch (error?.code) {
    case 'INVALID_PASSWORD':
      return changePasswordErrorMessages.wrongCurrentPassword
    case 'PASSWORD_TOO_SHORT':
      return changePasswordErrorMessages.tooShort
    case 'PASSWORD_TOO_LONG':
      return changePasswordErrorMessages.tooLong
    default:
      return changePasswordErrorMessages.generic
  }
}
