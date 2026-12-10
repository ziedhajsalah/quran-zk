import { createMiddleware, createStart } from '@tanstack/react-start'

// Outermost, so pages, server functions, auth routes and redirects all get the headers.
const securityHeaders = createMiddleware().server(async ({ request, next }) => {
  const result = await next()
  const { applySecurityHeaders } =
    await import('./server/security-headers.server')
  const response = result.response as Response | undefined
  if (!response) return result
  const secured = applySecurityHeaders(response, new URL(request.url))
  return secured === response ? result : secured
})

const canonicalOrigin = createMiddleware().server(async ({ request, next }) => {
  const { env } = await import('cloudflare:workers')
  const { canonicalOriginRedirect } =
    await import('./server/canonical-origin.server')
  const redirect = canonicalOriginRedirect(request, env.SITE_URL)
  return redirect ?? next()
})

export const startInstance = createStart(() => ({
  requestMiddleware: [securityHeaders, canonicalOrigin],
}))
