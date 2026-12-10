export type AccountRole = 'admin' | 'teacher' | 'student'
export type AccountStatus = 'active' | 'disabled'

/** The account fields the admin screens read, as listUsers returns them. */
export interface AccountSummary {
  id: string
  username: string
  displayName: string
  email: string | null
  roles: Array<AccountRole>
  status: AccountStatus
}

export const accountRoles: ReadonlyArray<AccountRole> = [
  'admin',
  'teacher',
  'student',
]
export const roleLabels: Record<AccountRole, string> = {
  admin: 'مشرف',
  teacher: 'معلم',
  student: 'طالب',
}
export const statusLabels: Record<AccountStatus, string> = {
  active: 'نشط',
  disabled: 'موقوف',
}

export type AccountFilters = {
  query: string
  role: AccountRole | 'all'
  status: AccountStatus | 'all'
}
export const defaultAccountFilters: AccountFilters = {
  query: '',
  role: 'all',
  status: 'all',
}

/** Filters by name, username or email and sorts by display name in Arabic order. */
export function filterAccounts<T extends AccountSummary>(
  accounts: ReadonlyArray<T>,
  filters: AccountFilters,
): Array<T> {
  const query = filters.query.trim().toLowerCase()
  return accounts
    .filter(
      (account) =>
        (filters.role === 'all' || account.roles.includes(filters.role)) &&
        (filters.status === 'all' || account.status === filters.status) &&
        (!query ||
          account.displayName.toLowerCase().includes(query) ||
          account.username.includes(query.replace(/^@/, '')) ||
          (account.email?.includes(query) ?? false)),
    )
    .sort((a, b) => a.displayName.localeCompare(b.displayName, 'ar'))
}
