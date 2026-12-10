import { useHydrated } from '@tanstack/react-router'

/**
 * The browser's current time in milliseconds, or `null` while server rendering
 * and during the hydration render.
 *
 * Text derived from "now" (relative times, overdue flags) differs between the
 * server and the browser whenever their clocks fall on different sides of a
 * minute/day boundary, and React then discards the server HTML for that
 * subtree. Render a clock-free fallback while this returns `null`. React
 * re-renders with the browser time right after hydration, and components that
 * mount later (client-side navigation) get the time on their first render.
 */
export function useClientNow(): number | null {
  return useHydrated() ? Date.now() : null
}
