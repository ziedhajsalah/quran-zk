import { Button } from '@mantine/core'
import { NotFoundState } from '.'
import type { Meta, StoryObj } from '@storybook/react-vite'

const meta = {
  title: 'Common/NotFoundState',
  component: NotFoundState,
  args: {
    title: 'الطالب غير موجود',
    message: 'لم نجد طالبًا نشطًا بهذا الرابط. ربما حُذف حسابه أو أُوقف.',
    action: <Button>العودة إلى الطلاب</Button>,
  },
} satisfies Meta<typeof NotFoundState>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}
