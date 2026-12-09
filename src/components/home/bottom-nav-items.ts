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

export function getBottomNavItems(user: {
  isAdmin: boolean
  isTeacher: boolean
}): Array<BottomNavItem> {
  return user.isAdmin || user.isTeacher
    ? staffBottomNavItems
    : studentBottomNavItems
}
