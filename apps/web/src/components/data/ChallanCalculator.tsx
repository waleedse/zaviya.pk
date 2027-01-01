'use client'
import { useState } from 'react'
import { CHALLAN_VEHICLES, fineFor, FINES } from '@/lib/karachi-challan'

const rs = (n: number) => `Rs ${n.toLocaleString('en-PK')}`
const field = 'mt-1 w-full rounded-xl border border-border bg-bg px-3 py-2 text-base'

export function ChallanCalculator() {
  const [vehicle, setVehicle] = useState(0)
  const [offence, setOffence] = useState('No helmet')
  const options = FINES.filter((r) => r[1][vehicle] != null)
  const r = fineFor(offence, vehicle)
  const pick = (v: number) => {
    setVehicle(v)
    if (!fineFor(offence, v)) setOffence('Overspeeding')
  }
  return (
    <div className="w-full max-w-[860px] rounded-2xl border border-border bg-bg p-5">
      <div className="grid gap-4 md:grid-cols-2">
        <label className="text-sm font-semibold">
          Vehicle
          <select className={field} value={vehicle} onChange={(e) => pick(Number(e.target.value))}>
            {CHALLAN_VEHICLES.map((x, i) => (
              <option key={x} value={i}>
                {x}
              </option>
            ))}
          </select>
        </label>
        <label className="text-sm font-semibold">
          Offence
          <select className={field} value={offence} onChange={(e) => setOffence(e.target.value)}>
            {options.map((x) => (
              <option key={x[0]} value={x[0]}>
                {x[0]}
              </option>
            ))}
          </select>
        </label>
      </div>
      {r ? (
        <p className="mt-4 text-lg" aria-live="polite">
          Fine: <strong>{rs(r.fine)}</strong>. Paid within 14 days: <strong>{rs(r.half)}</strong>. Demerit points: {r.points}.
        </p>
      ) : null}
    </div>
  )
}
