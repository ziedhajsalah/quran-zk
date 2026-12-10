import {
  ActionIcon,
  Avatar,
  Badge,
  Card,
  Group,
  Menu,
  Stack,
  Text,
} from '@mantine/core'
import {
  IconDots,
  IconKey,
  IconLock,
  IconLockOpen,
  IconPassword,
  IconPencil,
  IconTrash,
} from '@tabler/icons-react'
import type { AccountSummary } from '~/lib/accounts'
import { roleLabels, statusLabels } from '~/lib/accounts'
import { getInitials } from '~/utils/getInitials'

export type AccountAction =
  'edit' | 'setPassword' | 'issueResetCode' | 'toggleStatus' | 'remove'

export interface AccountListProps {
  accounts: ReadonlyArray<AccountSummary>
  currentUserId: string
  emptyMessage: string
  onAction: (action: AccountAction, account: AccountSummary) => void
}

export function AccountList({
  accounts,
  currentUserId,
  emptyMessage,
  onAction,
}: AccountListProps) {
  if (accounts.length === 0)
    return (
      <Card withBorder radius="lg" p="xl">
        <Text c="dimmed" ta="center">
          {emptyMessage}
        </Text>
      </Card>
    )

  return (
    <Stack gap="sm">
      {accounts.map((account) => (
        <AccountCard
          key={account.id}
          account={account}
          isSelf={account.id === currentUserId}
          onAction={(action) => onAction(action, account)}
        />
      ))}
    </Stack>
  )
}

function AccountCard({
  account,
  isSelf,
  onAction,
}: {
  account: AccountSummary
  isSelf: boolean
  onAction: (action: AccountAction) => void
}) {
  const disabled = account.status === 'disabled'
  return (
    <Card
      component="article"
      withBorder
      radius="lg"
      p="md"
      aria-label={account.displayName}
      style={{ overflowWrap: 'anywhere' }}
    >
      <Group wrap="nowrap" align="flex-start">
        <Avatar color={disabled ? 'gray' : 'primary'} radius="xl">
          {getInitials(account.displayName)}
        </Avatar>
        <Stack gap={4} style={{ minWidth: 0, flex: 1 }}>
          <Group gap="xs">
            <Text fw={700}>{account.displayName}</Text>
            {isSelf ? (
              <Badge variant="outline" size="sm">
                حسابك
              </Badge>
            ) : null}
          </Group>
          <Text c="dimmed" size="sm" dir="ltr" ta="right">
            @{account.username}
            {account.email ? ` · ${account.email}` : ''}
          </Text>
          <Group gap="xs">
            {account.roles.map((role) => (
              <Badge key={role} variant="light" size="sm">
                {roleLabels[role]}
              </Badge>
            ))}
            <Badge color={disabled ? 'red' : 'teal'} variant="dot" size="sm">
              {statusLabels[account.status]}
            </Badge>
          </Group>
        </Stack>
        <Menu
          position="bottom-end"
          withinPortal
          withInitialFocusPlaceholder={false}
        >
          <Menu.Target>
            <ActionIcon
              variant="subtle"
              color="gray"
              size="lg"
              aria-label={`إجراءات حساب ${account.displayName}`}
            >
              <IconDots size={18} />
            </ActionIcon>
          </Menu.Target>
          <Menu.Dropdown>
            <Menu.Item
              leftSection={<IconPencil size={16} />}
              onClick={() => onAction('edit')}
            >
              تعديل البيانات والأدوار
            </Menu.Item>
            {isSelf ? null : (
              <>
                <Menu.Item
                  leftSection={<IconPassword size={16} />}
                  onClick={() => onAction('setPassword')}
                >
                  تعيين كلمة مرور
                </Menu.Item>
                <Menu.Item
                  leftSection={<IconKey size={16} />}
                  onClick={() => onAction('issueResetCode')}
                >
                  إصدار رمز إعادة تعيين
                </Menu.Item>
                <Menu.Divider />
                <Menu.Item
                  leftSection={
                    disabled ? (
                      <IconLockOpen size={16} />
                    ) : (
                      <IconLock size={16} />
                    )
                  }
                  onClick={() => onAction('toggleStatus')}
                >
                  {disabled ? 'تفعيل الحساب' : 'إيقاف الحساب'}
                </Menu.Item>
                <Menu.Item
                  // Theme colors render at shade 6 here; the red text
                  // variable meets AA in both color schemes.
                  color="var(--mantine-color-red-text)"
                  leftSection={<IconTrash size={16} />}
                  onClick={() => onAction('remove')}
                >
                  حذف الحساب
                </Menu.Item>
              </>
            )}
          </Menu.Dropdown>
        </Menu>
      </Group>
    </Card>
  )
}
