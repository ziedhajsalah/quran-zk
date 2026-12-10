import { Link, createFileRoute, useNavigate } from '@tanstack/react-router'
import {
  Anchor,
  Box,
  Button,
  Container,
  Group,
  Notification,
  Stack,
  Text,
  Title,
  useMantineTheme,
} from '@mantine/core'
import { IconPlus } from '@tabler/icons-react'
import { useSuspenseQuery } from '@tanstack/react-query'
import { useMemo, useState } from 'react'
import type { AccountAction, AccountFormValues } from '~/components/admin'
import type { AccountSummary } from '~/lib/accounts'
import {
  AccountFiltersBar,
  AccountFormDrawer,
  AccountList,
  ConfirmAccountActionDialog,
  SetPasswordDrawer,
} from '~/components/admin'
import {
  BottomNav,
  HomeTopBar,
  createHomeDashboardData,
  getBottomNavItems,
} from '~/components/home'
import { formatArabicNumber } from '~/components/home/home-formatters'
import { defaultAccountFilters, filterAccounts } from '~/lib/accounts'
import { currentUserQuery } from '~/lib/auth-queries'
import { useAppMutation, usersQuery } from '~/lib/queries'
import * as accounts from '~/server/functions/accounts'

export const Route = createFileRoute('/_protected/admin/users')({
  loader: async ({ context }) => {
    await context.queryClient.ensureQueryData(usersQuery())
  },
  component: AdminUsersPage,
})

type OpenDialog =
  | { kind: 'create' }
  | {
      kind: Exclude<AccountAction, 'issueResetCode'>
      account: AccountSummary
    }

// Account changes affect student lists, dashboards and, for self-edits, the session.
const accountKeys = ['users', 'students', 'session']

function AdminUsersPage() {
  const theme = useMantineTheme()
  const navigate = useNavigate()
  const { data: me } = useSuspenseQuery(currentUserQuery)
  const { data: users } = useSuspenseQuery(usersQuery())
  const create = useAppMutation(accounts.adminCreate, accountKeys)
  const update = useAppMutation(accounts.adminUpdate, accountKeys)
  const setStatus = useAppMutation(accounts.adminSetStatus, accountKeys)
  const remove = useAppMutation(accounts.adminRemove, accountKeys)
  const setPassword = useAppMutation(accounts.adminResetPassword, [])
  const [filters, setFilters] = useState(defaultAccountFilters)
  const [dialog, setDialog] = useState<OpenDialog | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const chrome = useMemo(
    () => createHomeDashboardData(me.displayName),
    [me.displayName],
  )
  const visible = useMemo(
    () => filterAccounts(users, filters),
    [users, filters],
  )

  function close() {
    setDialog(null)
  }
  function handleAction(action: AccountAction, account: AccountSummary) {
    setNotice(null)
    if (action === 'issueResetCode')
      void navigate({
        to: '/admin/reset-password',
        search: { identifier: account.username },
      })
    else setDialog({ kind: action, account })
  }
  async function handleCreate(values: AccountFormValues) {
    await create({ ...values, password: values.password ?? '' })
    setNotice(`تم إنشاء حساب ${values.displayName}.`)
  }
  async function handleEdit(
    account: AccountSummary,
    values: AccountFormValues,
  ) {
    await update({
      userId: account.id,
      username: values.username,
      displayName: values.displayName,
      email: values.email,
      roles: values.roles,
    })
    setNotice(`تم حفظ تعديلات حساب ${values.displayName}.`)
  }
  async function handleSetPassword(account: AccountSummary, password: string) {
    await setPassword({ userId: account.id, password })
    setNotice(`تم تعيين كلمة مرور جديدة لحساب ${account.displayName}.`)
  }
  async function handleToggleStatus(account: AccountSummary) {
    const status = account.status === 'active' ? 'disabled' : 'active'
    await setStatus({ userId: account.id, status })
    setNotice(
      status === 'disabled'
        ? `تم إيقاف حساب ${account.displayName}.`
        : `تم تفعيل حساب ${account.displayName}.`,
    )
  }
  async function handleRemove(account: AccountSummary) {
    await remove({ userId: account.id })
    setNotice(`تم حذف حساب ${account.displayName}.`)
  }

  return (
    <Box
      style={{
        backgroundColor: theme.other.semanticColors.background,
        minHeight: '100vh',
      }}
    >
      <HomeTopBar brandName={chrome.brandName} />
      <Container
        component="main"
        size="xl"
        px={{ base: 'lg', sm: 'xl' }}
        py={{ base: 'lg', sm: 'xl' }}
        style={{ paddingBottom: '9rem' }}
      >
        <Stack gap="xl">
          <Group justify="space-between" align="flex-end" wrap="nowrap">
            <Stack gap="xs" style={{ minWidth: 0 }}>
              <Text c="var(--app-accent-text)" fw={700} size="sm">
                الإدارة
              </Text>
              <Title order={1}>الحسابات</Title>
              <Text c="dimmed">
                أنشئ الحسابات وعدّل بياناتها وأدوارها، وأوقفها أو احذفها.
              </Text>
            </Stack>
            <Button
              style={{ flexShrink: 0 }}
              leftSection={<IconPlus size={16} />}
              onClick={() => {
                setNotice(null)
                setDialog({ kind: 'create' })
              }}
            >
              حساب جديد
            </Button>
          </Group>

          <Anchor component={Link} to="/admin/reset-password" fw={700}>
            إصدار رمز إعادة تعيين كلمة المرور
          </Anchor>

          {notice ? (
            <Notification
              color="teal"
              title="تم"
              role="status"
              onClose={() => setNotice(null)}
              closeButtonProps={{ 'aria-label': 'إغلاق الإشعار' }}
            >
              {notice}
            </Notification>
          ) : null}

          <AccountFiltersBar filters={filters} onChange={setFilters} />
          <Text c="dimmed" size="sm" aria-live="polite">
            الحسابات المعروضة: {formatArabicNumber(visible.length)} من{' '}
            {formatArabicNumber(users.length)}
          </Text>
          <AccountList
            accounts={visible}
            currentUserId={me.id}
            emptyMessage="لا توجد حسابات مطابقة للبحث."
            onAction={handleAction}
          />
        </Stack>
      </Container>

      {/* Mounted only while open, so each opening starts from fresh fields. */}
      {dialog?.kind === 'create' ? (
        <AccountFormDrawer opened onClose={close} onSubmit={handleCreate} />
      ) : null}
      {dialog?.kind === 'edit' ? (
        <AccountFormDrawer
          opened
          account={dialog.account}
          isSelf={dialog.account.id === me.id}
          onClose={close}
          onSubmit={(values) => handleEdit(dialog.account, values)}
        />
      ) : null}
      {dialog?.kind === 'setPassword' ? (
        <SetPasswordDrawer
          opened
          accountName={dialog.account.displayName}
          onClose={close}
          onSubmit={(password) => handleSetPassword(dialog.account, password)}
        />
      ) : null}
      {dialog?.kind === 'toggleStatus' ? (
        <ConfirmAccountActionDialog
          opened
          {...statusDialogText(dialog.account)}
          onClose={close}
          onConfirm={() => handleToggleStatus(dialog.account)}
        />
      ) : null}
      {dialog?.kind === 'remove' ? (
        <ConfirmAccountActionDialog
          opened
          title="حذف الحساب"
          message={removalMessage(dialog.account)}
          confirmLabel="حذف نهائيًا"
          onClose={close}
          onConfirm={() => handleRemove(dialog.account)}
        />
      ) : null}

      <BottomNav activeItemId="admin" items={getBottomNavItems(me)} />
    </Box>
  )
}

function statusDialogText(account: AccountSummary) {
  return account.status === 'active'
    ? {
        title: 'إيقاف الحساب',
        message: `لن يتمكن ${account.displayName} من تسجيل الدخول، وسيُسجَّل خروجه من جميع الأجهزة حتى تعيد تفعيل الحساب.`,
        confirmLabel: 'إيقاف',
        color: 'red',
      }
    : {
        title: 'تفعيل الحساب',
        message: `سيتمكن ${account.displayName} من تسجيل الدخول مجددًا بكلمة مروره الحالية.`,
        confirmLabel: 'تفعيل',
        color: 'primary',
      }
}

function removalMessage(account: AccountSummary) {
  const studentData = account.roles.includes('student')
    ? ' مع كل تقييماته ومراجعاته وواجبات حفظه والملاحظات عنه'
    : ''
  return `سيُحذف حساب ${account.displayName}${studentData} نهائيًا، ولا يمكن التراجع عن ذلك. إن أردت منعه من الدخول فقط فأوقف الحساب بدلًا من حذفه.`
}
