import { ActionIcon, Badge, Group, Stack, Text, Tooltip } from '@mantine/core'
import { IconCalendar, IconCheck, IconX } from '@tabler/icons-react'
import type { Surah } from '~/data/surahs'
import { formatArabicNumber } from '~/components/home/home-formatters'
import { formatArabicDate } from '~/lib/arabic-date'
import { formatArabicRelative } from '~/lib/arabic-time'
import { useClientNow } from '~/lib/use-client-now'

export interface SurahReviewRowProps {
  surah: Surah
  assignedAt: number
  dueAt: number | null
  editable?: boolean
  onReschedule?: () => void
  onClose?: () => void
  onCancel?: () => void
}

export function SurahReviewRow({
  surah,
  assignedAt,
  dueAt,
  editable = false,
  onReschedule,
  onClose,
  onCancel,
}: SurahReviewRowProps) {
  // Clock-dependent output waits for hydration so server HTML stays stable.
  const now = useClientNow()
  const isOverdue =
    dueAt !== null && now !== null && dueAt < startOfUtcDay(now)

  return (
    <Group justify="space-between" wrap="nowrap" align="flex-start">
      <Stack gap={2} style={{ minWidth: 0 }}>
        <Text fw={700}>{surah.nameAr}</Text>
        <Text c="dimmed" size="sm">
          {`سورة رقم ${formatArabicNumber(surah.number)} • ${formatAssignedAt(assignedAt, now)}`}
        </Text>
        {dueAt !== null ? (
          <Badge
            color={isOverdue ? 'orange' : 'primary'}
            radius="xl"
            variant="light"
            mt={4}
          >
            {`${isOverdue ? 'تأخر — ' : ''}${formatDueDate(dueAt)}`}
          </Badge>
        ) : null}
      </Stack>

      {editable ? (
        <Group gap="xs" wrap="wrap" justify="flex-end">
          {onReschedule ? (
            <Tooltip label="تعديل الموعد">
              <ActionIcon
                variant="light"
                size="lg"
                radius="xl"
                onClick={onReschedule}
                aria-label="تعديل الموعد"
              >
                <IconCalendar size={18} />
              </ActionIcon>
            </Tooltip>
          ) : null}
          <Tooltip label="إغلاق">
            <ActionIcon
              variant="light"
              color="teal"
              size="lg"
              radius="xl"
              onClick={onClose}
              aria-label="إغلاق"
            >
              <IconCheck size={18} />
            </ActionIcon>
          </Tooltip>
          <Tooltip label="إلغاء">
            <ActionIcon
              variant="light"
              color="gray"
              size="lg"
              radius="xl"
              onClick={onCancel}
              aria-label="إلغاء"
            >
              <IconX size={18} />
            </ActionIcon>
          </Tooltip>
        </Group>
      ) : null}
    </Group>
  )
}

function startOfUtcDay(timestamp: number) {
  const date = new Date(timestamp)
  return Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate())
}

// Deadlines are UTC calendar dates, independent of the viewer's timezone.
const dateFormatter = new Intl.DateTimeFormat('ar', {
  timeZone: 'UTC',
  day: 'numeric',
  month: 'long',
  year: 'numeric',
})

function formatDueDate(ms: number) {
  return `الاستحقاق: ${dateFormatter.format(new Date(ms))}`
}

function formatAssignedAt(timestamp: number, now: number | null) {
  return now === null
    ? `أُسند في ${formatArabicDate(timestamp)}`
    : `أُسند ${formatArabicRelative(timestamp, now)}`
}
