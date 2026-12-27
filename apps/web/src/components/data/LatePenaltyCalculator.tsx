'use client'
import { useState } from 'react'
import { DUE, latePenalty } from '@/lib/late-filer'

const rs = (n: number) => `Rs ${n.toLocaleString('en-PK')}`
const field = 'mt-1 w-full rounded-xl border border-border bg-bg px-3 py-2 text-base'

/** Late filing penalty estimate; everything stays in the browser. */
export function LatePenaltyCalculator({ today }: { today: string }) {
  const [tax, setTax] = useState('60000')
  const [filed, setFiled] = useState(today)
  const [salaried, setSalaried] = useState(true)
  const amount = Number(tax.replace(/\D/g, ''))
  const r = latePenalty({ filed: filed || today, tax: amount, salaried })
  return (
    <div className="mt-3 rounded-2xl border border-border bg-surface p-5">
      <div className="grid gap-4 md:grid-cols-3">
        <label className="text-sm font-semibold">
          Tax payable for the year (Rs)
          <input className={field} inputMode="numeric" value={tax} onChange={(e) => setTax(e.target.value)} />
        </label>
        <label className="text-sm font-semibold">
          Day you file
          <input className={field} type="date" min={DUE.person} value={filed} onChange={(e) => setFiled(e.target.value)} />
        </label>
        <label className="text-sm font-semibold">
          Your income
          <select className={field} value={salaried ? 's' : 'o'} onChange={(e) => setSalaried(e.target.value === 's')}>
            <option value="s">75% or more from salary</option>
            <option value="o">Business or other</option>
          </select>
        </label>
      </div>
      <p className="mt-4 text-lg" aria-live="polite">
        {r.days === 0 ? (
          'On time: no late filing penalty.'
        ) : amount === 0 ? (
          <>No tax payable: the cap is 200% of the tax, which gives zero here. Confirm your case with FBR or a tax adviser.</>
        ) : (
          <>
            {r.days} days late: penalty {rs(r.full)}
            {r.off ? `, less ${r.off}%` : ''} = about <strong>{rs(r.due)}</strong>
          </>
        )}
      </p>
      <p className="mt-1 text-sm text-fg-muted">An estimate from section 182, for a person or AOP and Tax Year 2026. Your numbers stay in your browser.</p>
    </div>
  )
}
