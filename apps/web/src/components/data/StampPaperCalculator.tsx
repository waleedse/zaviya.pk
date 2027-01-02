'use client'
import { useState } from 'react'
import { homeRentDuty, STAMPS, stampFor } from '@/lib/stamp-paper'

const rs = (n: number) => `Rs ${n.toLocaleString('en-PK')}`
const field = 'mt-1 w-full rounded-xl border border-border bg-bg px-3 py-2 text-base'
const RENT = 'Rent agreement for a home, up to one year'

export function StampPaperCalculator() {
  const [doc, setDoc] = useState(STAMPS[0][0])
  const [rent, setRent] = useState('40000')
  const duty = doc === RENT ? homeRentDuty(Number(rent)) : stampFor(doc)
  return (
    <div className="w-full max-w-[860px] rounded-2xl border border-border bg-bg p-5">
      <div className="grid gap-4 md:grid-cols-2">
        <label className="text-sm font-semibold">
          Document
          <select className={field} value={doc} onChange={(e) => setDoc(e.target.value)}>
            {[RENT, ...STAMPS.map((r) => r[0])].map((x) => (
              <option key={x} value={x}>
                {x}
              </option>
            ))}
          </select>
        </label>
        {doc === RENT ? (
          <label className="text-sm font-semibold">
            Monthly rent in rupees
            <input className={field} type="number" inputMode="numeric" min={0} value={rent} onChange={(e) => setRent(e.target.value)} />
          </label>
        ) : null}
      </div>
      <p className="mt-4 text-lg" aria-live="polite">
        {duty ? (
          <>
            Stamp duty in Punjab: <strong>{rs(duty)}</strong>
          </>
        ) : (
          'Enter the monthly rent.'
        )}
      </p>
    </div>
  )
}
