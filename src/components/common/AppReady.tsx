import * as React from 'react'

// `<body data-app-ready>` tells browser tests that a freshly loaded page's
// content has hydrated and its controls have their event handlers.
//
// React hydrates the root shell first. TanStack Router renders route content
// inside the Suspense boundary of the root `<Outlet />`, which React hydrates
// afterwards at a lower priority, so a flag set from the root (for example
// with `useHydrated`) turns true too early. `AppReadyMarker` sets the flag
// from an effect inside that boundary instead: React commits the boundary's
// content all at once, so when the marker's effect runs the page has hydrated.
//
// The marker must be rendered at the top of the route content, so that it
// shares the boundary with whatever the route shows: the `/_protected` layout
// (every signed-in page), each other top-level route, and the shared
// not-found and error fallbacks. Pages below a layout that renders it need
// nothing. A route that adds its own Suspense boundary (`pendingComponent` or
// `wrapInSuspense`) hydrates separately, so it must render its own marker.
const AppReadyContext = React.createContext<() => void>(() => {})

/** The ready flag and the setter `AppReadyProvider` hands to markers. */
export function useAppReadyState() {
  const [ready, setReady] = React.useState(false)
  const markReady = React.useCallback(() => setReady(true), [])
  return [ready, markReady] as const
}

export function AppReadyProvider({
  markReady,
  children,
}: {
  markReady: () => void
  children: React.ReactNode
}) {
  return <AppReadyContext value={markReady}>{children}</AppReadyContext>
}

/** Marks the app ready once the content around it has hydrated. */
export function AppReadyMarker() {
  const markReady = React.useContext(AppReadyContext)
  React.useEffect(() => markReady(), [markReady])
  return null
}
