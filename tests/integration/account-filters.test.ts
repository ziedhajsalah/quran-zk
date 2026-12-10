import { describe, expect, it } from 'vitest'
import { defaultAccountFilters, filterAccounts } from '../../src/lib/accounts'
import type { AccountSummary } from '../../src/lib/accounts'

const accounts: Array<AccountSummary> = [
  {
    id: '1',
    username: 'zaid',
    displayName: 'زيد',
    email: null,
    roles: ['student'],
    status: 'active',
  },
  {
    id: '2',
    username: 'amina.t',
    displayName: 'أمينة',
    email: 'amina@example.com',
    roles: ['teacher', 'student'],
    status: 'active',
  },
  {
    id: '3',
    username: 'boss',
    displayName: 'بلال',
    email: null,
    roles: ['admin'],
    status: 'disabled',
  },
]

describe('admin account filters', () => {
  it('sorts by Arabic display name and matches name, username or email', () => {
    expect(
      filterAccounts(accounts, defaultAccountFilters).map((a) => a.id),
    ).toEqual(['2', '3', '1'])
    const ids = (query: string) =>
      filterAccounts(accounts, { ...defaultAccountFilters, query }).map(
        (a) => a.id,
      )
    expect(ids('زي')).toEqual(['1'])
    expect(ids('@AMINA')).toEqual(['2'])
    expect(ids('example.com')).toEqual(['2'])
  })
  it('filters by role and status together', () => {
    expect(
      filterAccounts(accounts, {
        ...defaultAccountFilters,
        role: 'student',
      }).map((a) => a.id),
    ).toEqual(['2', '1'])
    expect(
      filterAccounts(accounts, {
        ...defaultAccountFilters,
        status: 'disabled',
      }).map((a) => a.id),
    ).toEqual(['3'])
  })
})
