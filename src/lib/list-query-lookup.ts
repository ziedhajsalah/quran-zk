import type {
  FetchQueryOptions,
  QueryClient,
  QueryKey,
} from '@tanstack/react-query'

/**
 * Finds an item in a list query. A list cached before the item was created or
 * reactivated elsewhere would hide it, so a miss on cached data is checked
 * once more against a fresh fetch before the item is reported missing.
 */
export async function findInListQuery<TItem, TKey extends QueryKey>(
  queryClient: QueryClient,
  options: FetchQueryOptions<Array<TItem>, Error, Array<TItem>, TKey>,
  isMatch: (item: TItem) => boolean,
): Promise<TItem | undefined> {
  const wasCached = queryClient.getQueryData(options.queryKey) !== undefined
  const items = await queryClient.ensureQueryData(options)
  const match = items.find(isMatch)
  if (match || !wasCached) return match
  const fresh = await queryClient.fetchQuery({ ...options, staleTime: 0 })
  return fresh.find(isMatch)
}
