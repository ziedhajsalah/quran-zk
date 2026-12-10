import { Outlet, createFileRoute, redirect } from '@tanstack/react-router'
import { AppReadyMarker } from '~/components/common'
import { currentUserQuery } from '~/lib/auth-queries'

export const Route = createFileRoute('/_protected')({
  beforeLoad: async ({ context, location }) => {
    if (!context.isAuthenticated) {
      throw redirect({
        to: '/login',
        search: {
          redirect: location.href,
          reason: 'auth',
        },
      })
    }

    try {
      await context.queryClient.ensureQueryData(currentUserQuery)
    } catch (error) {
      const message = error instanceof Error ? error.message : ''
      const isAuthFailure =
        message === 'يلزم تسجيل الدخول.' ||
        message === 'غير مصرح لك بهذه العملية.'
      if (!isAuthFailure) {
        throw error
      }
      throw redirect({
        to: '/login',
        search: {
          redirect: location.href,
          reason: 'unauthorized',
        },
      })
    }
  },
  component: ProtectedLayout,
})

// Every signed-in page renders inside this layout, so one marker covers them.
function ProtectedLayout() {
  return (
    <>
      <Outlet />
      <AppReadyMarker />
    </>
  )
}
