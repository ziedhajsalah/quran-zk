import {
  Alert,
  Button,
  Drawer,
  PasswordInput,
  Stack,
  Text,
} from '@mantine/core'
import { useState } from 'react'
import type { FormEvent } from 'react'
import { extractActionErrorMessage } from '~/lib/action-errors'

export interface SetPasswordDrawerProps {
  opened: boolean
  accountName: string
  onClose: () => void
  onSubmit: (password: string) => Promise<void>
}

export function SetPasswordDrawer({
  opened,
  accountName,
  onClose,
  onSubmit,
}: SetPasswordDrawerProps) {
  const [password, setPassword] = useState('')
  const [confirmation, setConfirmation] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const mismatch = confirmation.length > 0 && confirmation !== password

  function reset() {
    setPassword('')
    setConfirmation('')
    setError(null)
  }
  function handleClose() {
    if (submitting) return
    reset()
    onClose()
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (submitting) return
    setSubmitting(true)
    setError(null)
    try {
      await onSubmit(password)
      reset()
      onClose()
    } catch (cause) {
      setError(extractActionErrorMessage(cause, 'تعذر تعيين كلمة المرور.'))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Drawer
      opened={opened}
      onClose={handleClose}
      position="bottom"
      size="80%"
      title="تعيين كلمة مرور جديدة"
      padding="lg"
      withCloseButton={!submitting}
      closeOnEscape={!submitting}
      closeOnClickOutside={!submitting}
      closeButtonProps={{ 'aria-label': 'إغلاق تعيين كلمة المرور' }}
    >
      <form onSubmit={handleSubmit}>
        <Stack gap="md">
          <Text c="dimmed">
            ستُعيَّن كلمة مرور جديدة لحساب {accountName}، وسيُسجَّل خروجه من
            جميع الأجهزة.
          </Text>
          {error ? (
            <Alert color="red" title="تعذر تعيين كلمة المرور" role="alert">
              {error}
            </Alert>
          ) : null}
          <PasswordInput
            label="كلمة المرور الجديدة"
            description="٨ أحرف على الأقل"
            value={password}
            disabled={submitting}
            onChange={(e) => setPassword(e.currentTarget.value)}
            required
          />
          <PasswordInput
            label="تأكيد كلمة المرور"
            value={confirmation}
            disabled={submitting}
            error={mismatch ? 'كلمتا المرور غير متطابقتين.' : undefined}
            onChange={(e) => setConfirmation(e.currentTarget.value)}
            required
          />
          <Button
            type="submit"
            loading={submitting}
            disabled={password.length < 8 || confirmation !== password}
          >
            تعيين كلمة المرور
          </Button>
        </Stack>
      </form>
    </Drawer>
  )
}
