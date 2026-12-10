import { Link, createFileRoute } from '@tanstack/react-router'
import {
  Anchor,
  Avatar,
  Badge,
  Box,
  Button,
  Card,
  Container,
  Divider,
  Group,
  Paper,
  SimpleGrid,
  Stack,
  Text,
  Title,
  useMantineTheme,
} from '@mantine/core'
import { useSuspenseQuery } from '@tanstack/react-query'
import { useMemo, useState } from 'react'
import { IconLogout } from '@tabler/icons-react'
import {
  BottomNav,
  HomeTopBar,
  createHomeDashboardData,
  getBottomNavItems,
} from '~/components/home'
import { ChangePasswordForm } from '~/components/profile/ChangePasswordForm'
import { roleLabels } from '~/lib/accounts'
import { authClient } from '~/lib/auth-client'
import {
  changePasswordErrorMessage,
  changePasswordErrorMessages,
} from '~/lib/auth-errors'
import { currentUserQuery } from '~/lib/auth-queries'
import { getInitials } from '~/utils/getInitials'

export const Route = createFileRoute('/_protected/profile')({
  component: ProfilePage,
})

function ProfilePage() {
  const theme = useMantineTheme()
  const { data: currentUser } = useSuspenseQuery(currentUserQuery)
  const [signingOut, setSigningOut] = useState(false)

  async function handleSignOut() {
    setSigningOut(true)
    try {
      await authClient.signOut()
    } finally {
      window.location.assign('/login')
    }
  }
  // Signs other devices out; this one gets a fresh session cookie.
  async function handleChangePassword(input: {
    currentPassword: string
    newPassword: string
  }) {
    const result = await authClient
      .changePassword({ ...input, revokeOtherSessions: true })
      .catch(() => {
        throw new Error(changePasswordErrorMessages.generic)
      })
    if (result.error) throw new Error(changePasswordErrorMessage(result.error))
  }
  const homeDashboardData = useMemo(
    () => createHomeDashboardData(currentUser.displayName),
    [currentUser.displayName],
  )
  const roleNames =
    currentUser.roles.length > 0
      ? currentUser.roles.map((role) => roleLabels[role])
      : [roleLabels.student]
  const profileFields = [
    {
      label: 'الاسم الكامل',
      value: currentUser.displayName,
    },
    {
      label: 'اسم المستخدم',
      value: currentUser.username ? `@${currentUser.username}` : 'غير مضاف بعد',
    },
    {
      label: 'البريد الإلكتروني',
      value: currentUser.email ?? 'غير متوفر',
    },
    {
      label: 'حالة الحساب',
      value: currentUser.status === 'active' ? 'نشط' : 'موقوف',
    },
  ]

  return (
    <Box
      style={{
        backgroundColor: theme.other.semanticColors.background,
        minHeight: '100vh',
      }}
    >
      <HomeTopBar brandName={homeDashboardData.brandName} />

      <Container
        size="xl"
        px={{ base: 'lg', sm: 'xl' }}
        py={{ base: 'lg', sm: 'xl' }}
        style={{ paddingBottom: '9rem' }}
      >
        <Stack gap="xl">
          <Stack gap="xs">
            <Text c="var(--app-accent-text)" fw={700} size="sm">
              الملف الشخصي
            </Text>
            <Title order={1}>بيانات الحساب</Title>
            <Text c="dimmed">
              هنا تجد المعلومات الأساسية المرتبطة بحسابك داخل التطبيق.
            </Text>
          </Stack>

          <Paper
            withBorder
            radius="xl"
            p={{ base: 'lg', sm: 'xl' }}
            shadow="sm"
          >
            <Stack gap="xl">
              <Group align="flex-start" wrap="nowrap">
                <Avatar color="primary" radius="xl" size={72}>
                  {getInitials(currentUser.displayName)}
                </Avatar>

                <Stack gap={6} style={{ minWidth: 0, flex: 1 }}>
                  <Group gap="sm" wrap="wrap">
                    <Title order={2} lineClamp={2} style={{ wordBreak: 'break-word' }}>
                      {currentUser.displayName || 'بدون اسم'}
                    </Title>
                    <Badge
                      color={currentUser.status === 'active' ? 'teal' : 'red'}
                      radius="xl"
                      variant="light"
                    >
                      {currentUser.status === 'active' ? 'نشط' : 'موقوف'}
                    </Badge>
                  </Group>

                  <Text c="dimmed">
                    {currentUser.username ? `@${currentUser.username}` : 'بدون اسم مستخدم'}
                  </Text>

                  <Group gap="xs">
                    {roleNames.map((role) => (
                      <Badge
                        key={role}
                        color="primary"
                        radius="xl"
                        variant="dot"
                      >
                        {role}
                      </Badge>
                    ))}
                  </Group>
                </Stack>
              </Group>

              <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="md">
                {profileFields.map((field) => (
                  <Card key={field.label} withBorder radius="lg" p="md">
                    <Stack gap={4}>
                      <Text c="dimmed" fw={600} size="sm">
                        {field.label}
                      </Text>
                      <Text fw={700}>{field.value}</Text>
                    </Stack>
                  </Card>
                ))}
              </SimpleGrid>

              {(currentUser.isAdmin || currentUser.isTeacher) ? (
                <Anchor component={Link} to="/staff/students" fw={700}>
                  إدارة الطلاب
                </Anchor>
              ) : null}
              {currentUser.isAdmin ? (
                <Anchor component={Link} to="/admin/users" fw={700}>
                  إدارة الحسابات
                </Anchor>
              ) : null}

              <Divider />

              <Button
                color="red"
                variant="light"
                leftSection={<IconLogout size={18} />}
                loading={signingOut}
                onClick={handleSignOut}
              >
                تسجيل الخروج
              </Button>
            </Stack>
          </Paper>

          <Paper
            withBorder
            radius="xl"
            p={{ base: 'lg', sm: 'xl' }}
            shadow="sm"
          >
            <ChangePasswordForm onSubmit={handleChangePassword} />
          </Paper>
        </Stack>
      </Container>

      <BottomNav activeItemId="profile" items={getBottomNavItems(currentUser)} />
    </Box>
  )
}
