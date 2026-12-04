import { ArrowUpRight, CalendarDays, MapPin } from 'lucide-react'
import type { ContentRecord, PublicCollection } from '@/lib/site'
import { collections, mediaUrl, Picture } from './site-ui'

export function niceDate(date?: string): string | undefined {
  if (!date) return
  const value = new Date(date)
  if (!Number.isFinite(value.getTime())) return
  return new Intl.DateTimeFormat('en', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  }).format(value)
}

export function RecordMeta({
  record,
  collection,
}: {
  record: ContentRecord
  collection: PublicCollection
}) {
  if (collection !== 'events') return null
  const start = niceDate(record.startsAt)
  const end = niceDate(record.endsAt)
  return (
    <div className="record-meta">
      {start && (
        <span>
          <CalendarDays aria-hidden="true" size={15} />
          <time dateTime={record.startsAt}>{start}</time>
          {end && end !== start && (
            <>
              {' '}
              – <time dateTime={record.endsAt}>{end}</time>
            </>
          )}
        </span>
      )}
      {record.location && (
        <span>
          <MapPin aria-hidden="true" size={15} />
          {record.location}
        </span>
      )}
    </div>
  )
}

function FieldPrint({ index }: { index: number }) {
  const i = index % 3
  return (
    <svg
      className={`field-print print-${i}`}
      viewBox="0 0 390 150"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      <g fill="none" stroke="currentColor" strokeWidth="2">
        {Array.from({ length: 16 }, (_, k) =>
          i === 0 ? (
            <path
              key={k}
              d={`M -25 ${150 + k * 9} Q 68 ${132 + k * 9} 134 ${67 + k * 9} T 280 ${9 + k * 9} T 414 ${-36 + k * 9}`}
            />
          ) : i === 1 ? (
            <path
              key={k}
              d={`M ${-25 + k * 11} 156 C ${7 + k * 11} 98 ${95 + k * 11} 87 ${95 + k * 11} 42 S ${97 + k * 11} -3 ${152 + k * 11} -26`}
            />
          ) : (
            <path
              key={k}
              d={`M -5 ${105 + k * 9} Q 85 ${16 + k * 9} 191 ${66 + k * 9} T 410 ${41 + k * 9}`}
            />
          ),
        )}
      </g>
    </svg>
  )
}

export function ContentCards({
  records,
  collection,
}: {
  records: ContentRecord[]
  collection: PublicCollection
}) {
  return (
    <div className="content-grid">
      {records.map((r, i) => (
        <article className="record-card" key={r.id}>
          <a
            href={`/${collection}/${encodeURIComponent(r.slug)}`}
            aria-label={r.title}
          >
            <div className="record-visual">
              {r.image && mediaUrl(r.image) ? (
                <Picture media={r.image} />
              ) : (
                <FieldPrint index={i} />
              )}
            </div>
            <div className="record-copy">
              <p className="record-kind">
                {r.category ||
                  r.resourceType ||
                  r.roleTitle ||
                  collections[collection].singular}
              </p>
              <div className="record-heading">
                <h3>{r.title}</h3>
                <ArrowUpRight aria-hidden="true" size={22} />
              </div>
              {r.summary && <p className="record-summary">{r.summary}</p>}
              <RecordMeta record={r} collection={collection} />
            </div>
          </a>
        </article>
      ))}
    </div>
  )
}
