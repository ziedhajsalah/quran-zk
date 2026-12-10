import { Select, SimpleGrid, TextInput } from '@mantine/core'
import { IconSearch } from '@tabler/icons-react'
import type { AccountFilters } from '~/lib/accounts'
import { accountRoles, roleLabels, statusLabels } from '~/lib/accounts'

export interface AccountFiltersBarProps {
  filters: AccountFilters
  onChange: (filters: AccountFilters) => void
}

const roleOptions = [
  { value: 'all', label: 'كل الأدوار' },
  ...accountRoles.map((role) => ({ value: role, label: roleLabels[role] })),
]
const statusOptions = [
  { value: 'all', label: 'كل الحالات' },
  { value: 'active', label: statusLabels.active },
  { value: 'disabled', label: statusLabels.disabled },
]

export function AccountFiltersBar({
  filters,
  onChange,
}: AccountFiltersBarProps) {
  return (
    <SimpleGrid cols={{ base: 1, sm: 3 }} spacing="sm">
      <TextInput
        label="بحث"
        placeholder="الاسم أو اسم المستخدم أو البريد"
        leftSection={<IconSearch size={16} />}
        value={filters.query}
        onChange={(e) => onChange({ ...filters, query: e.currentTarget.value })}
      />
      <Select
        label="الدور"
        data={roleOptions}
        value={filters.role}
        allowDeselect={false}
        onChange={(value) =>
          onChange({
            ...filters,
            role: (value ?? 'all') as AccountFilters['role'],
          })
        }
      />
      <Select
        label="الحالة"
        data={statusOptions}
        value={filters.status}
        allowDeselect={false}
        onChange={(value) =>
          onChange({
            ...filters,
            status: (value ?? 'all') as AccountFilters['status'],
          })
        }
      />
    </SimpleGrid>
  )
}
