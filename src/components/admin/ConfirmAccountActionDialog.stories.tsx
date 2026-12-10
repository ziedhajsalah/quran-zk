import { ConfirmAccountActionDialog } from '.'
import type { Meta, StoryObj } from '@storybook/react-vite'

const meta = {
  title: 'Admin/ConfirmAccountActionDialog',
  component: ConfirmAccountActionDialog,
  parameters: { layout: 'fullscreen' },
  args: {
    opened: true,
    title: 'حذف الحساب',
    message:
      'سيُحذف حساب أمينة سالم وكل بياناته نهائيًا. لا يمكن التراجع عن ذلك.',
    confirmLabel: 'حذف نهائيًا',
    onClose: () => console.log('close'),
    onConfirm: () => Promise.resolve(),
  },
} satisfies Meta<typeof ConfirmAccountActionDialog>

export default meta
type Story = StoryObj<typeof meta>

export const Delete: Story = {}
export const LastAdmin: Story = {
  args: {
    title: 'إيقاف الحساب',
    message: 'لن يتمكن صاحب الحساب من تسجيل الدخول حتى تعيد تفعيله.',
    confirmLabel: 'إيقاف',
    color: 'orange',
    onConfirm: () =>
      Promise.reject(new Error('يجب إبقاء مشرف نشط واحد على الأقل.')),
  },
}
