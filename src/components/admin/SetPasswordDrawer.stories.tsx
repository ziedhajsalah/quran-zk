import { SetPasswordDrawer } from '.'
import type { Meta, StoryObj } from '@storybook/react-vite'

const meta = {
  title: 'Admin/SetPasswordDrawer',
  component: SetPasswordDrawer,
  parameters: { layout: 'fullscreen' },
  args: {
    opened: true,
    accountName: 'أمينة سالم',
    onClose: () => console.log('close'),
    onSubmit: () => new Promise((resolve) => setTimeout(resolve, 1000)),
  },
} satisfies Meta<typeof SetPasswordDrawer>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}
