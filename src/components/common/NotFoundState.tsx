import { Container, Paper, Stack, Text, ThemeIcon, Title } from '@mantine/core'
import { IconMapOff } from '@tabler/icons-react'
import type { ReactNode } from 'react'

export interface NotFoundStateProps {
  title: string
  message: string
  /** A link or button that leads somewhere useful. */
  action: ReactNode
}

export function NotFoundState({ title, message, action }: NotFoundStateProps) {
  return (
    <Container size="xs" py="xl">
      <Paper withBorder radius="xl" p="xl" shadow="sm">
        <Stack gap="md" align="center" ta="center">
          <ThemeIcon size={56} radius="xl" variant="light" color="primary">
            <IconMapOff size={28} />
          </ThemeIcon>
          <Title order={1} size="h2">
            {title}
          </Title>
          <Text c="dimmed">{message}</Text>
          {action}
        </Stack>
      </Paper>
    </Container>
  )
}
