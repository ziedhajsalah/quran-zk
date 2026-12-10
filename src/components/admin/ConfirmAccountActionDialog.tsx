import { Alert, Button, Group, Modal, Stack, Text } from '@mantine/core'
import { useState } from 'react'
import { extractActionErrorMessage } from '~/lib/action-errors'

export interface ConfirmAccountActionDialogProps {
  opened: boolean
  title: string
  message: string
  confirmLabel: string
  color?: string
  onClose: () => void
  onConfirm: () => Promise<void>
}

/** Confirms a disable, enable or delete and shows why it failed, if it does. */
export function ConfirmAccountActionDialog({
  opened,
  title,
  message,
  confirmLabel,
  color = 'red',
  onClose,
  onConfirm,
}: ConfirmAccountActionDialogProps) {
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  function handleCancel() {
    if (submitting) return
    setError(null)
    onClose()
  }

  async function handleConfirm() {
    if (submitting) return
    setSubmitting(true)
    setError(null)
    try {
      await onConfirm()
      onClose()
    } catch (cause) {
      setError(extractActionErrorMessage(cause, 'تعذر إتمام العملية.'))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Modal
      opened={opened}
      onClose={handleCancel}
      title={title}
      centered
      size="sm"
      withCloseButton={!submitting}
      closeButtonProps={{ 'aria-label': 'إغلاق التأكيد' }}
    >
      <Stack gap="md">
        <Text>{message}</Text>
        {error ? (
          <Alert color="red" role="alert">
            {error}
          </Alert>
        ) : null}
        <Group justify="flex-end" gap="sm">
          <Button
            variant="default"
            onClick={handleCancel}
            disabled={submitting}
          >
            إلغاء
          </Button>
          <Button color={color} onClick={handleConfirm} loading={submitting}>
            {confirmLabel}
          </Button>
        </Group>
      </Stack>
    </Modal>
  )
}
