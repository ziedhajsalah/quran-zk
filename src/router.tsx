import { createRouter } from '@tanstack/react-router'
import { QueryClient } from '@tanstack/react-query'
import { setupRouterSsrQueryIntegration } from '@tanstack/react-router-ssr-query'
import { routeTree } from './routeTree.gen'
import { AppReadyMarker, PageNotFound } from './components/common'

export function getRouter() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { staleTime: 30_000, gcTime: 5 * 60_000 } },
  })

  const router = createRouter({
    routeTree,
    defaultPreload: 'intent',
    context: { queryClient },
    scrollRestoration: true,
    defaultPreloadStaleTime: 30_000,
    defaultErrorComponent: () => (
      <>
        <p>تعذر تحميل الصفحة. حاول مرة أخرى.</p>
        <AppReadyMarker />
      </>
    ),
    defaultNotFoundComponent: PageNotFound,
  })

  setupRouterSsrQueryIntegration({ router, queryClient })

  return router
}
