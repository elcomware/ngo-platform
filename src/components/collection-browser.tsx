import { ArrowLeft, ArrowRight, Search } from 'lucide-react'
import type { ContentPage, PublicCollection } from '@/lib/site'
import { collections } from './site-ui'
import { ContentCards } from './content-cards'

export function collectionPageHref(
  collection: PublicCollection,
  q: string,
  category: string,
  page: number,
) {
  const params = new URLSearchParams()
  if (q) params.set('q', q)
  if (category) params.set('category', category)
  if (page > 1) params.set('page', String(page))
  const search = params.toString()
  return '/' + collection + (search ? '?' + search : '')
}

export function CollectionBrowser({
  collection,
  result,
  query,
  category,
}: {
  collection: PublicCollection
  result: ContentPage
  query: string
  category: string
}) {
  const { records, categories, page, totalDocs, totalPages } = result
  const filtered = Boolean(query || category)
  const { label, singular } = collections[collection]
  return (
    <section
      className="wrap section browse-section"
      aria-label={`Browse ${label.toLowerCase()}`}
    >
      <form
        role="search"
        className="browse-form"
        method="get"
        action={`/${collection}`}
      >
        <label className="search-field">
          <span>Search {label.toLowerCase()}</span>
          <span className="search-control">
            <Search size={17} aria-hidden="true" />
            <input
              type="search"
              name="q"
              defaultValue={query}
              placeholder={`Search by keyword`}
              maxLength={160}
            />
          </span>
        </label>
        {(categories.length > 0 || category) && (
          <label className="filter-field">
            <span>{collection === 'team' ? 'Role' : 'Category'}</span>
            <select name="category" defaultValue={category}>
              <option value="">
                All {collection === 'team' ? 'roles' : 'categories'}
              </option>
              {category && !categories.includes(category) && (
                <option value={category}>{category}</option>
              )}
              {categories.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </label>
        )}
        <button type="submit" className="action action--primary">
          Search
        </button>
        {(query || category) && (
          <a className="reset-link" href={`/${collection}`}>
            Clear filters
          </a>
        )}
      </form>
      {records.length ? (
        <>
          <h2 className="results-heading">
            {totalDocs} {totalDocs === 1 ? 'result' : 'results'}
          </h2>
          <ContentCards records={records} collection={collection} />
          {totalPages > 1 && (
            <nav aria-label="Results pages" className="results-pagination">
              {page > 1 && (
                <a
                  rel="prev"
                  href={collectionPageHref(
                    collection,
                    query,
                    category,
                    page - 1,
                  )}
                >
                  <ArrowLeft size={16} aria-hidden="true" />
                  Previous
                </a>
              )}
              <span>
                Page {page} of {totalPages}
              </span>
              {page < totalPages && (
                <a
                  rel="next"
                  href={collectionPageHref(
                    collection,
                    query,
                    category,
                    page + 1,
                  )}
                >
                  Next
                  <ArrowRight size={16} aria-hidden="true" />
                </a>
              )}
            </nav>
          )}
        </>
      ) : (
        <div className="empty-state">
          <h2>
            {filtered
              ? 'No matches found'
              : `No ${label.toLowerCase()} published yet`}
          </h2>
          <p>
            {filtered
              ? 'Try another keyword or clear your filters to see all entries.'
              : `New ${singular.toLowerCase()} entries will appear here when published.`}
          </p>
          {filtered && (
            <a href={`/${collection}`}>Show all {label.toLowerCase()}</a>
          )}
        </div>
      )}
    </section>
  )
}
