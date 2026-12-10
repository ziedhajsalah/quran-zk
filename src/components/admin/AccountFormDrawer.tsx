import {
  Alert,
  Button,
  Checkbox,
  Drawer,
  Group,
  PasswordInput,
  Stack,
  TextInput,
} from '@mantine/core'
import { useState } from 'react'
import type { FormEvent } from 'react'
import type { AccountRole, AccountSummary } from '~/lib/accounts'
import { extractActionErrorMessage } from '~/lib/action-errors'
import { accountRoles, roleLabels } from '~/lib/accounts'

export type AccountFormValues = {
  username: string
  displayName: string
  email: string | null
  roles: Array<AccountRole>
  password?: string
}

export interface AccountFormDrawerProps {
  opened: boolean
  /** The account to edit; a new account is created when omitted. */
  account?: AccountSummary
  /** Admins cannot remove their own admin role from this screen. */
  isSelf?: boolean
  onClose: () => void
  onSubmit: (values: AccountFormValues) => Promise<void>
}

// Fields start from `account`; mount a fresh drawer for each opening.
export function AccountFormDrawer({
  opened,
  account,
  isSelf = false,
  onClose,
  onSubmit,
}: AccountFormDrawerProps) {
  const editing = account !== undefined
  const [displayName, setDisplayName] = useState(account?.displayName ?? '')
  const [username, setUsername] = useState(account?.username ?? '')
  const [email, setEmail] = useState(account?.email ?? '')
  const [roles, setRoles] = useState<Array<AccountRole>>(
    account?.roles ?? ['student'],
  )
  const [password, setPassword] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const keepsAdmin = isSelf && account?.roles.includes('admin')

  function handleClose() {
    if (submitting) return
    setError(null)
    onClose()
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (submitting) return
    setSubmitting(true)
    setError(null)
    try {
      await onSubmit({
        username: username.trim(),
        displayName: displayName.trim(),
        email: email.trim() ? email.trim() : null,
        roles,
        ...(editing ? {} : { password }),
      })
      onClose()
    } catch (cause) {
      setError(
        extractActionErrorMessage(
          cause,
          editing ? 'تعذر حفظ التعديلات.' : 'تعذر إنشاء الحساب.',
        ),
      )
    } finally {
      setSubmitting(false)
    }
  }

  const canSubmit =
    username.trim().length >= 3 &&
    displayName.trim().length > 0 &&
    roles.length > 0 &&
    (editing || password.length >= 8)

  return (
    <Drawer
      opened={opened}
      onClose={handleClose}
      position="bottom"
      size="80%"
      title={editing ? 'تعديل الحساب' : 'إضافة حساب جديد'}
      padding="lg"
      withCloseButton={!submitting}
      closeOnEscape={!submitting}
      closeOnClickOutside={!submitting}
      closeButtonProps={{
        'aria-label': editing ? 'إغلاق تعديل الحساب' : 'إغلاق إضافة حساب',
      }}
    >
      <form onSubmit={handleSubmit}>
        <Stack gap="md">
          {error ? (
            <Alert
              color="red"
              title={editing ? 'تعذر حفظ التعديلات' : 'تعذر إنشاء الحساب'}
              role="alert"
            >
              {error}
            </Alert>
          ) : null}
          <TextInput
            label="الاسم الكامل"
            value={displayName}
            disabled={submitting}
            onChange={(e) => setDisplayName(e.currentTarget.value)}
            required
          />
          <TextInput
            label="اسم المستخدم"
            description="٣ إلى ٣٢ حرفًا، أحرف لاتينية وأرقام و . _ -"
            dir="ltr"
            value={username}
            disabled={submitting}
            onChange={(e) => setUsername(e.currentTarget.value)}
            required
          />
          <TextInput
            label="البريد الإلكتروني (اختياري)"
            type="email"
            dir="ltr"
            value={email}
            disabled={submitting}
            onChange={(e) => setEmail(e.currentTarget.value)}
          />
          <Checkbox.Group
            label="الأدوار"
            description={
              keepsAdmin
                ? 'لا يمكنك إزالة صلاحية الإشراف من حسابك.'
                : 'اختر دورًا واحدًا على الأقل.'
            }
            value={roles}
            onChange={(value) => setRoles(value as Array<AccountRole>)}
            required
          >
            <Group gap="lg" mt="xs">
              {accountRoles.map((role) => (
                <Checkbox
                  key={role}
                  value={role}
                  label={roleLabels[role]}
                  disabled={submitting || (keepsAdmin && role === 'admin')}
                />
              ))}
            </Group>
          </Checkbox.Group>
          {editing ? null : (
            <PasswordInput
              label="كلمة المرور"
              description="٨ أحرف على الأقل"
              value={password}
              disabled={submitting}
              onChange={(e) => setPassword(e.currentTarget.value)}
              required
            />
          )}
          <Button type="submit" loading={submitting} disabled={!canSubmit}>
            {editing ? 'حفظ التعديلات' : 'إنشاء الحساب'}
          </Button>
        </Stack>
      </form>
    </Drawer>
  )
}
