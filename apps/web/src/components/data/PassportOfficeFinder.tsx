'use client'

import { useState } from 'react'
import { findOffices, OFFICES } from '@/lib/passport-offices'

/** Every passport office on the official list; the whole list is in the HTML and typing narrows it. */
export function PassportOfficeFinder() {
  const [query, setQuery] = useState('')
  const found = findOffices(query)
  const provinces = [...new Set(found.map((o) => o.province))]
  return (
    <div className="mt-3">
      <label className="block font-semibold" htmlFor="office-city">
        Type your city or tehsil
      </label>
      <input
        id="office-city"
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Rawalpindi"
        className="mt-1 min-h-11 w-full max-w-[420px] rounded-lg border border-border bg-bg px-3"
      />
      <p aria-live="polite" className="mt-2 text-sm text-fg-muted">
        {found.length === 0 ? 'No office on the official list matches. Try the district name.' : `${found.length} of ${OFFICES.length} offices`}
      </p>
      {provinces.map((p) => {
        const rows = found.filter((o) => o.province === p)
        return (
          <details key={p} open={query.trim() !== '' || undefined} className="mt-3 rounded-xl border border-border p-3">
            <summary className="min-h-11 cursor-pointer py-2 font-semibold">
              {p} ({rows.length})
            </summary>
            <ul className="divide-y divide-border">
              {rows.map((o) => (
                <li key={`${o.name}-${o.address}`} className="py-2">
                  <strong>{o.name}</strong>
                  {o.inNadra && <span className="ms-2 rounded bg-accent-soft px-2 text-sm">in NADRA</span>}
                  <br />
                  {o.address || 'The official list gives no address.'}
                  {o.phone && <span className="block text-sm text-fg-muted">Phone: {o.phone}</span>}
                </li>
              ))}
            </ul>
          </details>
        )
      })}
    </div>
  )
}
