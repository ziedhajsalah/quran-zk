import { describe, expect, it } from 'vitest'
import { applySecurityHeaders } from '../../src/server/security-headers.server'

const https = new URL('https://example.com/students')

describe('security headers', () => {
  it('adds the policy headers to an ordinary response', async () => {
    const original = new Response('<p>مرحبا</p>', {
      headers: { 'content-type': 'text/html' },
    })
    const secured = applySecurityHeaders(original, https)
    expect(secured).toBe(original)
    expect(secured.headers.get('x-frame-options')).toBe('DENY')
    expect(secured.headers.get('x-content-type-options')).toBe('nosniff')
    expect(secured.headers.get('content-security-policy')).toContain(
      "frame-ancestors 'none'",
    )
    expect(secured.headers.get('referrer-policy')).toBe(
      'strict-origin-when-cross-origin',
    )
    expect(secured.headers.get('strict-transport-security')).toContain(
      'max-age=31536000',
    )
    expect(await secured.text()).toBe('<p>مرحبا</p>')
  })
  it('copies responses whose headers are immutable', () => {
    const redirect = Response.redirect('https://example.com/login', 307)
    const secured = applySecurityHeaders(redirect, https)
    expect(secured.status).toBe(307)
    expect(secured.headers.get('location')).toBe('https://example.com/login')
    expect(secured.headers.get('x-frame-options')).toBe('DENY')
  })
  it('keeps headers a route already set and skips HSTS on plain HTTP', () => {
    const response = new Response(null, {
      headers: { 'referrer-policy': 'no-referrer' },
    })
    const secured = applySecurityHeaders(
      response,
      new URL('http://localhost:3000/'),
    )
    expect(secured.headers.get('referrer-policy')).toBe('no-referrer')
    expect(secured.headers.has('strict-transport-security')).toBe(false)
  })
})
