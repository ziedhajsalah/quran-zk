import { accountStoryData } from './account-fixtures'
import { AccountList } from '.'
import type { Meta, StoryObj } from '@storybook/react-vite'

const meta = {
  title: 'Admin/AccountList',
  component: AccountList,
  args: {
    accounts: accountStoryData,
    currentUserId: 'admin-1',
    emptyMessage: 'لا توجد حسابات مطابقة.',
    onAction: (action, account) => console.log(action, account.username),
  },
} satisfies Meta<typeof AccountList>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}
export const Empty: Story = { args: { accounts: [] } }
