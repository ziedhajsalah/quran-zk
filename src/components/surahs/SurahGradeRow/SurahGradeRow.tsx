import { Badge, Chip, Group, Stack, Text } from '@mantine/core'
import type { SurahGrade } from '~/data/grades'
import type { Surah } from '~/data/surahs'
import { GRADE_COLORS, GRADE_LABELS, GRADE_ORDER } from '~/data/grades'
import { formatArabicNumber } from '~/components/home/home-formatters'
import { formatArabicDate } from '~/lib/arabic-date'
import { formatArabicRelative } from '~/lib/arabic-time'
import { useClientNow } from '~/lib/use-client-now'

export interface SurahGradeRowProps {
  surah: Surah
  grade: SurahGrade
  updatedAt: number
  editable?: boolean
  onChange?: (grade: SurahGrade) => void
}

export function SurahGradeRow({
  surah,
  grade,
  updatedAt,
  editable = false,
  onChange,
}: SurahGradeRowProps) {
  const now = useClientNow()
  return (
    <Stack gap="sm">
      <Group justify="space-between" wrap="nowrap" align="flex-start">
        <Stack gap={2} style={{ minWidth: 0 }}>
          <Text fw={700}>{surah.nameAr}</Text>
          <Text c="dimmed" size="sm">
            {`سورة رقم ${formatArabicNumber(surah.number)} • ${formatUpdatedAt(updatedAt, now)}`}
          </Text>
        </Stack>
        {!editable ? (
          <Badge color={GRADE_COLORS[grade]} radius="xl" variant="light">
            {GRADE_LABELS[grade]}
          </Badge>
        ) : null}
      </Group>

      {editable ? (
        <Chip.Group
          multiple={false}
          value={grade}
          onChange={(value) => {
            if (!value) return
            if (
              value === 'good' ||
              value === 'medium' ||
              value === 'forgotten'
            ) {
              onChange?.(value)
            }
          }}
        >
          <Group gap="xs">
            {GRADE_ORDER.map((g) => (
              <Chip key={g} value={g} color={GRADE_COLORS[g]} variant="light">
                {GRADE_LABELS[g]}
              </Chip>
            ))}
          </Group>
        </Chip.Group>
      ) : null}
    </Stack>
  )
}

function formatUpdatedAt(timestamp: number, now: number | null) {
  return now === null
    ? `آخر تقييم في ${formatArabicDate(timestamp)}`
    : `آخر تقييم ${formatArabicRelative(timestamp, now)}`
}
