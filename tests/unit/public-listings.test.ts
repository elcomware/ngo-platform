import { beforeEach, describe, expect, it, vi } from 'vitest'
import { getContentPage } from '../../src/lib/site'
import { collectionPageHref } from '../../src/components/collection-browser'

const { find, findDistinct, findGlobal } = vi.hoisted(() => ({
  find: vi.fn(),
  findDistinct: vi.fn(),
  findGlobal: vi.fn(),
}))
vi.mock('payload', () => ({
  getPayload: async () => ({ find, findDistinct, findGlobal }),
  createLocalReq: vi.fn(),
}))
vi.mock('@payload-config', () => ({ default: {} }))
vi.mock('next/headers', () => ({
  draftMode: async () => ({ isEnabled: false }),
  headers: vi.fn(),
}))

beforeEach(() => {
  vi.clearAllMocks()
  findGlobal.mockImplementation(({ slug }) => {
    if (slug === 'platform-settings')
      return {
        enabledModules: [
          'programmes',
          'resources',
          'events',
          'team',
          'stories',
        ],
      }
    return {}
  })
  findDistinct.mockResolvedValue({ values: [] })
  find.mockResolvedValue({ docs: [], page: 1, totalDocs: 0, totalPages: 0 })
})

describe('public collection pagination', () => {
  it('requests the database page and searches the whole published collection, including category values outside that page', async () => {
    find.mockResolvedValue({
      docs: [{ id: 125, title: 'Last garden', slug: 'last-garden' }],
      page: 11,
      totalDocs: 125,
      totalPages: 11,
    })
    findDistinct.mockResolvedValue({
      values: [
        { category: 'Gardens' },
        { category: 'Arts' },
        { category: null },
      ],
    })
    const result = await getContentPage('programmes', {
      page: 11,
      q: ' gardeners ',
      category: 'Gardens',
    })
    expect(find).toHaveBeenCalledWith(
      expect.objectContaining({
        collection: 'programmes',
        limit: 12,
        page: 11,
        overrideAccess: false,
        user: null,
        draft: false,
        where: {
          and: [
            { _status: { equals: 'published' } },
            {
              or: [
                { title: { like: 'gardeners' } },
                { summary: { like: 'gardeners' } },
                { category: { like: 'gardeners' } },
              ],
            },
            { category: { equals: 'Gardens' } },
          ],
        },
      }),
    )
    expect(findDistinct).toHaveBeenCalledWith(
      expect.objectContaining({
        collection: 'programmes',
        field: 'category',
        where: { _status: { equals: 'published' } },
        overrideAccess: false,
        user: null,
      }),
    )
    expect(result).toMatchObject({
      page: 11,
      totalDocs: 125,
      totalPages: 11,
      categories: ['Arts', 'Gardens'],
    })
  })

  it('recovers a stale page number without reporting an empty collection', async () => {
    find
      .mockResolvedValueOnce({
        docs: [],
        page: 400,
        totalDocs: 0,
        totalPages: 0,
      })
      .mockResolvedValueOnce({
        docs: [
          {
            id: 3,
            title: 'Neighbourhood tables',
            slug: 'neighbourhood-tables',
          },
        ],
        page: 1,
        totalDocs: 15,
        totalPages: 2,
      })
    const result = await getContentPage('stories', { page: 400 })
    expect(find.mock.calls.map(([args]) => args.page)).toEqual([400, 1])
    expect(result).toMatchObject({ page: 1, totalDocs: 15, totalPages: 2 })
    expect(findDistinct).not.toHaveBeenCalled()
  })

  it('searches event locations without querying a nonexistent category field', async () => {
    await getContentPage('events', { q: 'garden', category: 'irrelevant' })
    const args = find.mock.calls[0][0]
    expect(args.where.and[1].or).toContainEqual({
      location: { like: 'garden' },
    })
    expect(args.where.and).toHaveLength(2)
    expect(args.sort).toEqual(['startsAt', 'id'])
    expect(findDistinct).not.toHaveBeenCalled()
  })

  it.each([
    ['resources', 'resourceType'],
    ['team', 'roleTitle'],
  ] as const)(
    'uses the configured %s grouping column',
    async (collection, field) => {
      await getContentPage(collection, { category: 'Practice' })
      expect(findDistinct).toHaveBeenCalledWith(
        expect.objectContaining({ collection, field }),
      )
      expect(find.mock.calls[0][0].where.and).toContainEqual({
        [field]: { equals: 'Practice' },
      })
    },
  )

  it('retains the search and category when moving between pages', () => {
    expect(collectionPageHref('programmes', 'food & growing', 'A/B', 2)).toBe(
      '/programmes?q=food+%26+growing&category=A%2FB&page=2',
    )
    expect(collectionPageHref('programmes', '', '', 1)).toBe('/programmes')
  })
})
