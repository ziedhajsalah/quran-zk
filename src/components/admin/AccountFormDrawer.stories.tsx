import { accountStoryData } from './account-fixtures'
import { AccountFormDrawer } from '.'
import type { Meta, StoryObj } from '@storybook/react-vite'

const meta = {
  title: 'Admin/AccountFormDrawer',
  component: AccountFormDrawer,
  parameters: { layout: 'fullscreen' },
  args: {
    opened: true,
    onClose: () => console.log('close'),
    onSubmit: (values) => {
      console.log(values)
      return Promise.resolve()
    },
  },
} satisfies Meta<typeof AccountFormDrawer>

export default meta
type Story = StoryObj<typeof meta>

export const Create: Story = {}
export const EditSelf: Story = {
  args: { account: accountStoryData[0], isSelf: true },
}
export const Failure: Story = {
  args: {
    account: accountStoryData[1],
    onSubmit: () =>
      Promise.reject(
        new Error('اسم المستخدم مستخدم بالفعل. اختر اسم مستخدم آخر.'),
      ),
  },
}
