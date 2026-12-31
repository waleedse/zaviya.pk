'use client'
import { useState } from 'react'
import { ROADS, tollFor, VEHICLES, type Vehicle } from '@/lib/toll-tax'

const rs = (n: number) => `Rs ${n.toLocaleString('en-PK')}`
const field = 'mt-1 w-full rounded-xl border border-border bg-bg px-3 py-2 text-base'

export function TollCalculator() {
  const [road, setRoad] = useState('M-2')
  const [v, setV] = useState<Vehicle>('car')
  const [both, setBoth] = useState(false)
  const [trips, setTrips] = useState('1')
  const total = tollFor(road, v, both, Number(trips))
  return (
    <div className="w-full max-w-[860px] rounded-2xl border border-border bg-bg p-5">
      <div className="grid gap-4 md:grid-cols-4">
        <label className="text-sm font-semibold">
          Road
          <select className={field} value={road} onChange={(e) => setRoad(e.target.value)}>
            {ROADS.map((r) => (
              <option key={r.code} value={r.code}>
                {r.code}: {r.name}
              </option>
            ))}
          </select>
        </label>
        <label className="text-sm font-semibold">
          Vehicle
          <select className={field} value={v} onChange={(e) => setV(e.target.value as Vehicle)}>
            {VEHICLES.map((x) => (
              <option key={x.id} value={x.id}>
                {x.label}
              </option>
            ))}
          </select>
        </label>
        <label className="text-sm font-semibold">
          Journey
          <select className={field} value={both ? '2' : '1'} onChange={(e) => setBoth(e.target.value === '2')}>
            <option value="1">One way</option>
            <option value="2">Both ways</option>
          </select>
        </label>
        <label className="text-sm font-semibold">
          Number of trips
          <input className={field} type="number" min={1} max={99} inputMode="numeric" value={trips} onChange={(e) => setTrips(e.target.value)} />
        </label>
      </div>
      <p className="mt-4 text-lg" aria-live="polite">
        {total == null ? 'The NHA notification prints no coaster rate for this road.' : <>Toll: <strong>{rs(total)}</strong></>}
      </p>
      <p className="mt-1 text-sm text-fg-muted">Motorway rates are for the full length. You pay less if you join or leave on the way.</p>
    </div>
  )
}
