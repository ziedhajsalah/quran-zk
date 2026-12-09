import { eq, or } from 'drizzle-orm'
import { user } from './db/schema/auth'
import {
  consumeRateLimit,
  pruneRateLimits,
  rateLimitKey,
  refundRateLimit,
} from './rate-limit.server'
import type { Database } from './db.server'
import type { AuthEnvironment } from './auth.server'

const SIGN_IN_PATHS = ['/api/auth/sign-in/username', '/api/auth/sign-in/email']
const IP_RULE = { window: 60, max: 30 }
const ACCOUNT_RULE = { window: 300, max: 5 }

type Slot = { key: string; rule: { window: number; max: number } }
type SignInCheck = { refused: Response | null; slots: Array<Slot> }

function tooMany(retryAfter: number) {
  return Response.json(
    { message: 'محاولات كثيرة. حاول مرة أخرى لاحقاً.' },
    {
      status: 429,
      headers: { 'Retry-After': String(retryAfter) },
    },
  )
}
function foreignOrigin() {
  return Response.json(
    { message: 'غير مصرح لك بهذه العملية.', code: 'INVALID_ORIGIN' },
    { status: 403 },
  )
}

export function isSignInRequest(request: Request) {
  return (
    request.method === 'POST' &&
    SIGN_IN_PATHS.includes(new URL(request.url).pathname)
  )
}

// Cloudflare overwrites this header; never trust caller-controlled forwarded IP headers.
function clientIp(request: Request) {
  return request.headers.get('cf-connecting-ip') ?? 'unknown'
}
async function accountKey(
  db: Database,
  config: AuthEnvironment,
  request: Request,
) {
  let body: unknown
  try {
    body = await request.clone().json()
  } catch (error) {
    if (error instanceof SyntaxError) return null
    throw error
  }
  if (typeof body !== 'object' || body === null) return null
  const fields = body as Record<string, unknown>
  const path = new URL(request.url).pathname
  const identifier = fields[path.endsWith('/username') ? 'username' : 'email']
  if (typeof identifier !== 'string' || identifier.length > 320) return null
  const normalized = identifier.trim().toLowerCase()
  const existing = (
    await db
      .select({ id: user.id })
      .from(user)
      .where(or(eq(user.username, normalized), eq(user.email, normalized)))
      .limit(1)
  ).at(0)
  return rateLimitKey(
    config.BETTER_AUTH_SECRET,
    'sign-in-account-ip',
    `${clientIp(request)}:${existing ? `id:${existing.id}` : `input:${normalized}`}`,
  )
}

/**
 * Applies the per-IP and per-account sign-in limits and reports the slots it
 * used. Requests from a foreign origin are refused before any counter changes,
 * so other sites can neither guess passwords around the limits nor lock
 * accounts out.
 */
async function checkSignIn(
  db: Database,
  config: AuthEnvironment,
  request: Request,
): Promise<SignInCheck> {
  if (!isSignInRequest(request)) return { refused: null, slots: [] }
  if (
    request.headers.has('origin') &&
    request.headers.get('origin') !== new URL(config.SITE_URL).origin
  )
    return { refused: foreignOrigin(), slots: [] }
  await pruneRateLimits(db)
  const ip: Slot = {
    key: rateLimitKey(
      config.BETTER_AUTH_SECRET,
      'sign-in-ip',
      clientIp(request),
    ),
    rule: IP_RULE,
  }
  const ipResult = await consumeRateLimit(db, ip.key, ip.rule)
  if (!ipResult.allowed)
    return { refused: tooMany(ipResult.retryAfter!), slots: [] }
  const key = await accountKey(db, config, request)
  if (!key) return { refused: null, slots: [ip] }
  const account: Slot = { key, rule: ACCOUNT_RULE }
  const result = await consumeRateLimit(db, account.key, account.rule)
  return result.allowed
    ? { refused: null, slots: [ip, account] }
    : { refused: tooMany(result.retryAfter!), slots: [] }
}

/** Returns the response that refuses this sign-in attempt, if any. */
export async function limitSignIn(
  db: Database,
  config: AuthEnvironment,
  request: Request,
) {
  return (await checkSignIn(db, config, request)).refused
}

/**
 * Runs one auth request through the sign-in limits. A successful sign-in
 * gives its slots back, so only failed attempts count.
 */
export async function withSignInLimit(
  db: Database,
  config: AuthEnvironment,
  request: Request,
  handle: (request: Request) => Promise<Response>,
) {
  const { refused, slots } = await checkSignIn(db, config, request)
  if (refused) return refused
  const response = await handle(request)
  if (response.ok)
    for (const slot of slots) await refundRateLimit(db, slot.key, slot.rule)
  return response
}
