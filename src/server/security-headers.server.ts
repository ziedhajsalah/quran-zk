// Defense-in-depth headers for every response the Worker produces. The policy
// only restricts framing, plugins, base URLs and form targets, so Mantine's
// inline styles and the TanStack bootstrap scripts are unaffected.
const baseHeaders: Record<string, string> = {
  'Content-Security-Policy':
    "frame-ancestors 'none'; base-uri 'self'; object-src 'none'; form-action 'self'",
  'X-Frame-Options': 'DENY',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), geolocation=(), payment=(), usb=()',
}
const hsts = 'max-age=31536000; includeSubDomains'

export function securityHeadersFor(url: URL): Record<string, string> {
  return url.protocol === 'https:'
    ? { ...baseHeaders, 'Strict-Transport-Security': hsts }
    : baseHeaders
}

/** Returns the response with security headers, copying it when its headers are immutable. */
export function applySecurityHeaders(response: Response, url: URL): Response {
  const headers = securityHeadersFor(url)
  const set = (target: Response) => {
    for (const [name, value] of Object.entries(headers))
      if (!target.headers.has(name)) target.headers.set(name, value)
  }
  try {
    set(response)
    return response
  } catch {
    // Response.redirect() and fetched responses have immutable headers.
    const copy = new Response(response.body, response)
    set(copy)
    return copy
  }
}
