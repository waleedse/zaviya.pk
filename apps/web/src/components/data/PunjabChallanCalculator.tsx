'use client'
import { useState } from 'react'
import { PB_FINES, PB_VEHICLES, pbTotal } from '@/lib/punjab-challan'

const rs = (n: number) => `Rs ${n.toLocaleString('en-PK')}`

export function PunjabChallanCalculator() {
  const [vehicle, setVehicle] = useState(0)
  const [picked, setPicked] = useState<string[]>(['No helmet'])
  const total = pbTotal(picked, vehicle)
  const toggle = (label: string) => setPicked((p) => (p.includes(label) ? p.filter((x) => x !== label) : [...p, label]))
  return (
    <div className="w-full max-w-[860px] rounded-2xl border border-border bg-bg p-5">
      <label className="text-sm font-semibold">
        Vehicle
        <select className="mt-1 w-full rounded-xl border border-border bg-bg px-3 py-2 text-base md:max-w-[320px]" value={vehicle} onChange={(e) => setVehicle(Number(e.target.value))}>
          {PB_VEHICLES.map((x, i) => (
            <option key={x} value={i}>
              {x}
            </option>
          ))}
        </select>
      </label>
      <fieldset className="mt-4">
        <legend className="text-sm font-semibold">Tick the offences on the challan</legend>
        <div className="mt-2 grid max-h-[260px] gap-x-6 gap-y-1 overflow-y-auto md:grid-cols-2">
          {PB_FINES.filter((r) => r[1][vehicle] != null).map(([label]) => (
            <label key={label} className="flex items-start gap-2 py-1">
              <input type="checkbox" className="mt-1.5" checked={picked.includes(label)} onChange={() => toggle(label)} />
              <span>{label}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <p className="mt-4 text-lg" aria-live="polite">
        {total.count ? (
          <>
            Total fine: <strong>{rs(total.fine)}</strong>. Licence points: <strong>{total.points}</strong>.
          </>
        ) : (
          'Tick at least one offence.'
        )}
      </p>
    </div>
  )
}
