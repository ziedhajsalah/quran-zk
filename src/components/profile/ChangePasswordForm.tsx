import { Alert, Button, PasswordInput, Stack, Text, Title } from '@mantine/core'
import { useState } from 'react'
import type { FormEvent } from 'react'

export interface ChangePasswordFormProps {
  /** Resolves on success; rejects with an Error whose message is shown. */
  onSubmit: (input: {
    currentPassword: string
    newPassword: string
  }) => Promise<void>
}

export function ChangePasswordForm({ onSubmit }: ChangePasswordFormProps) {
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmation, setConfirmation] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [changed, setChanged] = useState(false)
  const mismatch = confirmation.length > 0 && confirmation !== newPassword

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (submitting) return
    setSubmitting(true)
    setError(null)
    setChanged(false)
    try {
      await onSubmit({ currentPassword, newPassword })
      setCurrentPassword('')
      setNewPassword('')
      setConfirmation('')
      setChanged(true)
    } catch (cause) {
      setError(
        cause instanceof Error && cause.message
          ? cause.message
          : 'تعذر تغيير كلمة المرور. حاول مرة أخرى.',
      )
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} aria-labelledby="change-password-title">
      <Stack gap="md">
        <div>
          <Title order={2} size="h3" id="change-password-title">
            تغيير كلمة المرور
          </Title>
          <Text c="dimmed" size="sm">
            سيُسجَّل خروجك من الأجهزة الأخرى بعد التغيير.
          </Text>
        </div>
        {changed ? (
          <Alert color="teal" title="تم تغيير كلمة المرور" role="status">
            استخدم كلمة المرور الجديدة عند تسجيل الدخول القادم.
          </Alert>
        ) : null}
        {error ? (
          <Alert color="red" title="تعذر تغيير كلمة المرور" role="alert">
            {error}
          </Alert>
        ) : null}
        <PasswordInput
          label="كلمة المرور الحالية"
          autoComplete="current-password"
          value={currentPassword}
          disabled={submitting}
          onChange={(e) => setCurrentPassword(e.currentTarget.value)}
          required
        />
        <PasswordInput
          label="كلمة المرور الجديدة"
          description="٨ أحرف على الأقل"
          autoComplete="new-password"
          value={newPassword}
          disabled={submitting}
          onChange={(e) => setNewPassword(e.currentTarget.value)}
          required
        />
        <PasswordInput
          label="تأكيد كلمة المرور الجديدة"
          autoComplete="new-password"
          value={confirmation}
          disabled={submitting}
          error={mismatch ? 'كلمتا المرور غير متطابقتين.' : undefined}
          onChange={(e) => setConfirmation(e.currentTarget.value)}
          required
        />
        <Button
          type="submit"
          variant="light"
          loading={submitting}
          disabled={
            currentPassword.length === 0 ||
            newPassword.length < 8 ||
            confirmation !== newPassword
          }
        >
          تغيير كلمة المرور
        </Button>
      </Stack>
    </form>
  )
}
