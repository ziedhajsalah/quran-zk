import { Paper } from '@mantine/core'
import { ChangePasswordForm } from './ChangePasswordForm'
import type { Meta, StoryObj } from '@storybook/react-vite'

const meta = {
  title: 'Profile/ChangePasswordForm',
  component: ChangePasswordForm,
  decorators: [
    (Story) => (
      <Paper withBorder radius="xl" p="xl" maw={480}>
        <Story />
      </Paper>
    ),
  ],
  args: {
    onSubmit: () => new Promise((resolve) => setTimeout(resolve, 800)),
  },
} satisfies Meta<typeof ChangePasswordForm>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}
export const WrongCurrentPassword: Story = {
  args: {
    onSubmit: () => Promise.reject(new Error('كلمة المرور الحالية غير صحيحة.')),
  },
}
