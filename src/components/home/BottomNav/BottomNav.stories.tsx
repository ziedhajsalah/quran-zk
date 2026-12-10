import {
  RouterProvider,
  createMemoryHistory,
  createRootRoute,
  createRouter,
} from '@tanstack/react-router'
import { getBottomNavItems, staffBottomNavItems } from '../bottom-nav-items'
import { homeDashboardStoryData } from '../home-dashboard.fixtures'
import { BottomNav } from '.'
import type { Meta, StoryObj } from '@storybook/react-vite'

const meta = {
  title: 'Home/BottomNav',
  component: BottomNav,
  args: {
    items: homeDashboardStoryData.bottomNavItems,
    activeItemId: homeDashboardStoryData.activeBottomNavId,
    fixed: false,
  },
  parameters: {
    layout: 'fullscreen',
  },
  decorators: [
    (Story) => (
      <div style={{ maxWidth: 480, margin: '0 auto', padding: '1rem 1rem 2rem' }}>
        <Story />
      </div>
    ),
    (Story) => {
      const root = createRootRoute({ component: () => <Story /> })
      const router = createRouter({
        routeTree: root,
        history: createMemoryHistory({ initialEntries: ['/'] }),
      })
      return <RouterProvider router={router} />
    },
  ],
} satisfies Meta<typeof BottomNav>

export default meta

type Story = StoryObj<typeof meta>

export const Default: Story = {}

export const Staff: Story = {
  args: { items: staffBottomNavItems },
}

// Every item at once, as an admin who also teaches and studies sees it.
export const AdminTeacherStudent: Story = {
  args: {
    items: getBottomNavItems({ isAdmin: true, isTeacher: true, isStudent: true }),
    activeItemId: 'admin',
  },
}
