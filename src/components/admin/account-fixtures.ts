import type { AccountSummary } from '~/lib/accounts'

export const accountStoryData: Array<AccountSummary> = [
  {
    id: 'admin-1',
    username: 'headmaster',
    displayName: 'عبد الرحمن العلي',
    email: 'admin@example.com',
    roles: ['admin', 'teacher'],
    status: 'active',
  },
  {
    id: 'teacher-1',
    username: 'amina.t',
    displayName: 'أمينة سالم',
    email: null,
    roles: ['teacher', 'student'],
    status: 'active',
  },
  {
    id: 'student-1',
    username: 'zaid',
    displayName: 'زيد بن محمد بن عبد الله آل عبد الرحيم الطويل الاسم',
    email: null,
    roles: ['student'],
    status: 'disabled',
  },
]
