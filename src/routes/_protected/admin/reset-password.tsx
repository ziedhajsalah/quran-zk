import { Link, createFileRoute, useHydrated } from '@tanstack/react-router'
import {
  Alert,
  Anchor,
  Box,
  Button,
  Container,
  CopyButton,
  Group,
  Paper,
  Stack,
  Text,
  TextInput,
  Title,
  useMantineTheme,
} from '@mantine/core'
import { useSuspenseQuery } from '@tanstack/react-query'
import * as React from 'react'
import {
  BottomNav,
  HomeTopBar,
  createHomeDashboardData,
  getBottomNavItems,
} from '~/components/home'
import { currentUserQuery } from '~/lib/auth-queries'
import { extractActionErrorMessage } from '~/lib/action-errors'
import { useAppMutation } from '~/lib/queries'
import { formatArabicCount, minuteCount } from '~/lib/arabic-plural'
import * as resetCodes from '~/server/functions/reset-codes'

type ResetPasswordSearch = {
  /** Prefills the form when the admin comes from an account's menu. */
  identifier?: string
}

export const Route = createFileRoute('/_protected/admin/reset-password')({
  validateSearch: (search): ResetPasswordSearch => ({
    identifier:
      typeof search.identifier === 'string' ? search.identifier : undefined,
  }),
  component: AdminResetPasswordPage,
})

type IssuedCode = {
  code: string
  expiresAt: number
}

function AdminResetPasswordPage() {
  const theme = useMantineTheme()
  const hydrated = useHydrated()
  const search = Route.useSearch()
  const { data: me } = useSuspenseQuery(currentUserQuery)
  const issue = useAppMutation(resetCodes.adminIssue, [])
  const [identifier, setIdentifier] = React.useState(search.identifier ?? '')
  const [loading, setLoading] = React.useState(false)
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null)
  const [issued, setIssued] = React.useState<IssuedCode | null>(null)

  React.useEffect(() => {
    return () => {
      setIssued(null)
    }
  }, [])

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()

    setErrorMessage(null)
    setLoading(true)
    try {
      const result = await issue({ identifier: identifier.trim() })
      setIssued({ code: result.code, expiresAt: result.expiresAt })
    } catch (error) {
      console.error('admin reset code issue failed', error)
      setErrorMessage(extractActionErrorMessage(error, 'تعذر إصدار الرمز.'))
    } finally {
      setLoading(false)
    }
  }

  function handleIssueAnother() {
    setIssued(null)
    setIdentifier('')
    setErrorMessage(null)
  }

  return (
    <Box
      style={{
        backgroundColor: theme.other.semanticColors.background,
        minHeight: '100vh',
      }}
    >
      <HomeTopBar
        brandName={createHomeDashboardData(me.displayName).brandName}
      />
      <Container
        component="main"
        size="xs"
        py="xl"
        style={{ paddingBottom: '9rem' }}
      >
        <Stack gap="md">
          <Anchor component={Link} to="/admin/users" fw={700}>
            العودة إلى الحسابات
          </Anchor>
          <Paper withBorder radius="xl" p="xl" shadow="sm">
            <Stack gap="lg">
              <div>
                <Title order={1}>إعادة تعيين كلمة مرور مستخدم</Title>
                <Text c="dimmed" mt="xs">
                  أدخل البريد الإلكتروني أو اسم المستخدم الخاص بالمستخدم ليصدر
                  له رمز إعادة تعيين صالح لمدة محدودة.
                </Text>
              </div>

              {issued ? (
                <IssuedCodeBlock
                  issued={issued}
                  onIssueAnother={handleIssueAnother}
                />
              ) : (
                <>
                  {errorMessage ? (
                    <Alert color="red" title="تعذر إصدار الرمز">
                      {errorMessage}
                    </Alert>
                  ) : null}

                  <form onSubmit={handleSubmit}>
                    <Stack gap="md">
                      <TextInput
                        disabled={!hydrated}
                        label="البريد الإلكتروني أو اسم المستخدم"
                        placeholder="name@example.com أو username"
                        value={identifier}
                        onChange={(event) =>
                          setIdentifier(event.currentTarget.value)
                        }
                        required
                      />

                      <Button
                        disabled={!hydrated}
                        type="submit"
                        loading={loading}
                        fullWidth
                      >
                        إصدار الرمز
                      </Button>
                    </Stack>
                  </form>
                </>
              )}
            </Stack>
          </Paper>
        </Stack>
      </Container>
      <BottomNav activeItemId="admin" items={getBottomNavItems(me)} />
    </Box>
  )
}

function IssuedCodeBlock({
  issued,
  onIssueAnother,
}: {
  issued: IssuedCode
  onIssueAnother: () => void
}) {
  const expirationLabel = formatExpiration(issued.expiresAt)

  return (
    <Stack gap="lg">
      <Alert color="teal" title="تم إصدار الرمز">
        انسخ الرمز الآن وأرسله للمستخدم. لن يُعرض مرة أخرى.
      </Alert>

      <Paper withBorder radius="lg" p="lg" bg="var(--mantine-color-gray-0)">
        <Stack gap="sm" align="center">
          <Text c="dimmed" fw={600} size="sm">
            رمز إعادة التعيين
          </Text>
          <Text
            fw={700}
            size="2.5rem"
            style={{ letterSpacing: '0.5rem', fontFamily: 'monospace' }}
          >
            {issued.code}
          </Text>
          <CopyButton value={issued.code} timeout={2000}>
            {({ copied, copy }) => (
              <Button
                variant={copied ? 'filled' : 'light'}
                color={copied ? 'teal' : 'primary'}
                onClick={copy}
              >
                {copied ? 'تم النسخ' : 'نسخ الرمز'}
              </Button>
            )}
          </CopyButton>
        </Stack>
      </Paper>

      <Stack gap="xs">
        <Text c="dimmed" size="sm">
          <Text component="span" fw={700}>
            صالح حتى:{' '}
          </Text>
          {expirationLabel}
        </Text>
        <Alert color="orange" title="تنبيه">
          الرمز يُعرض لمرة واحدة فقط. إذا فُقد، أصدر رمزًا جديدًا (سيُلغي الرمز
          السابق).
        </Alert>
      </Stack>

      <Group justify="flex-end">
        <Button variant="subtle" onClick={onIssueAnother}>
          إصدار رمز لمستخدم آخر
        </Button>
      </Group>
    </Stack>
  )
}

function formatExpiration(expiresAt: number) {
  const date = new Date(expiresAt)
  const time = date.toLocaleTimeString('ar', {
    hour: '2-digit',
    minute: '2-digit',
  })
  const minutesLeft = Math.max(0, Math.round((expiresAt - Date.now()) / 60000))
  return `${time} (بعد ${formatArabicCount(minutesLeft, minuteCount)})`
}
