import { Link } from '@tanstack/react-router'
import { Button } from '@mantine/core'
import { AppReadyMarker } from './AppReady'
import { NotFoundState } from './NotFoundState'

export function PageNotFound() {
  return (
    <>
      <NotFoundState
        title="الصفحة غير موجودة"
        message="ربما تغيّر الرابط أو حُذفت الصفحة."
        action={
          <Button component={Link} to="/">
            العودة إلى الرئيسية
          </Button>
        }
      />
      <AppReadyMarker />
    </>
  )
}
