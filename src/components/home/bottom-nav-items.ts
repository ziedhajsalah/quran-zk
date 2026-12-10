import type { BottomNavItem } from './home-dashboard.types'

export const studentBottomNavItems: Array<BottomNavItem> = [
  { id: 'home', label: 'الرئيسية', icon: 'home', to: '/' },
  { id: 'surahs', label: 'حفظي', icon: 'lessons', to: '/surahs' },
  { id: 'profile', label: 'الملف الشخصي', icon: 'profile', to: '/profile' },
]

export const staffBottomNavItems: Array<BottomNavItem> = [
  { id: 'home', label: 'الرئيسية', icon: 'home', to: '/' },
  { id: 'students', label: 'الطلاب', icon: 'students', to: '/staff/students' },
  { id: 'work', label: 'الواجبات', icon: 'work', to: '/staff/work' },
  { id: 'profile', label: 'الملف الشخصي', icon: 'profile', to: '/profile' },
]

const surahsItem = studentBottomNavItems[1]

/** The navigation for the current user's roles; staff who also study keep حفظي. */
export function getBottomNavItems(user: {
  isAdmin: boolean
  isTeacher: boolean
  isStudent: boolean
}): Array<BottomNavItem> {
  if (!user.isAdmin && !user.isTeacher) return studentBottomNavItems
  if (!user.isStudent) return staffBottomNavItems
  const profileIndex = staffBottomNavItems.length - 1
  return [
    ...staffBottomNavItems.slice(0, profileIndex),
    surahsItem,
    ...staffBottomNavItems.slice(profileIndex),
  ]
}
