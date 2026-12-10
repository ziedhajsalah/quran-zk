import { describe, expect, it } from 'vitest'
import { getBottomNavItems } from '../../src/components/home/bottom-nav-items'

const ids = (roles: {
  isAdmin?: boolean
  isTeacher?: boolean
  isStudent?: boolean
}) =>
  getBottomNavItems({
    isAdmin: false,
    isTeacher: false,
    isStudent: false,
    ...roles,
  }).map((item) => item.id)

describe('bottom navigation by role', () => {
  it.each([
    ['students', { isStudent: true }, ['home', 'surahs', 'profile']],
    ['teachers', { isTeacher: true }, ['home', 'students', 'work', 'profile']],
    [
      'teachers who study',
      { isTeacher: true, isStudent: true },
      ['home', 'students', 'work', 'surahs', 'profile'],
    ],
    [
      'admins',
      { isAdmin: true },
      ['home', 'students', 'work', 'admin', 'profile'],
    ],
    [
      'admins who teach and study',
      { isAdmin: true, isTeacher: true, isStudent: true },
      ['home', 'students', 'work', 'surahs', 'admin', 'profile'],
    ],
  ] as const)('%s', (_label, roles, expected) => {
    expect(ids(roles)).toEqual(expected)
  })

  it('links the admin item to account management', () => {
    expect(
      getBottomNavItems({ isAdmin: true, isTeacher: false, isStudent: false }),
    ).toContainEqual(
      expect.objectContaining({
        id: 'admin',
        label: 'الإدارة',
        to: '/admin/users',
      }),
    )
  })
})
