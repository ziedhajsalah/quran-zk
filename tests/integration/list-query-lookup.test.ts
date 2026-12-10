import { QueryClient, queryOptions } from '@tanstack/react-query'
import { describe, expect, it } from 'vitest'
import { findInListQuery } from '~/lib/list-query-lookup'

type Student = { id: string }

function setup(responses: Array<Array<Student>>) {
  // Mirrors the router's defaults, where cached lists stay fresh for 30s.
  const queryClient = new QueryClient({
    defaultOptions: { queries: { staleTime: 30_000, retry: false } },
  })
  let calls = 0
  const query = queryOptions({
    queryKey: ['students'],
    queryFn: () => {
      const response = responses[Math.min(calls, responses.length - 1)]
      calls += 1
      return Promise.resolve(response)
    },
  })
  const find = (id: string) =>
    findInListQuery(queryClient, query, (student) => student.id === id)
  return { queryClient, find, fetchCount: () => calls }
}

describe('findInListQuery', () => {
  it('answers from the cached list when the item is there', async () => {
    const { find, fetchCount } = setup([[{ id: 'a' }]])
    await find('a')

    await expect(find('a')).resolves.toEqual({ id: 'a' })
    expect(fetchCount()).toBe(1)
  })

  it('finds an item added after the list was cached', async () => {
    const { find, fetchCount, queryClient } = setup([
      [{ id: 'a' }],
      [{ id: 'a' }, { id: 'b' }],
    ])
    await find('a')

    await expect(find('b')).resolves.toEqual({ id: 'b' })
    expect(fetchCount()).toBe(2)
    expect(queryClient.getQueryData(['students'])).toEqual([
      { id: 'a' },
      { id: 'b' },
    ])
  })

  it('fetches once when nothing was cached and the item is missing', async () => {
    const { find, fetchCount } = setup([[{ id: 'a' }]])

    await expect(find('missing')).resolves.toBeUndefined()
    expect(fetchCount()).toBe(1)
  })

  it('reports a missing item after checking a fresh list', async () => {
    const { find, fetchCount } = setup([[{ id: 'a' }]])
    await find('a')

    await expect(find('missing')).resolves.toBeUndefined()
    expect(fetchCount()).toBe(2)
  })
})
