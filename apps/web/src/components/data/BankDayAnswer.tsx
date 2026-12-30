'use client'
import { useEffect, useState } from 'react'
import type { BankDay } from '@/lib/bank-days'

const TONE: Record<BankDay['state'], string> = {
  open: 'border-green-600',
  selected: 'border-amber-500',
  check: 'border-amber-500',
  closed: 'border-red-600',
}
const pktToday = () => new Date(Date.now() + 5 * 3_600_000).toISOString().slice(0, 10)

/**
 * Today and tomorrow. The page is cached, so a copy made before midnight would name yesterday: the browser picks the
 * right day again from the days the server sent.
 */
export function BankDayAnswer({ days, labels }: { days: BankDay[]; labels: Record<string, string> }) {
  const [first, setFirst] = useState(0)
  useEffect(() => {
    const i = days.findIndex((d) => d.day === pktToday())
    if (i > 0 && i < days.length - 1) setFirst(i)
  }, [days])
  return (
    <div className="grid w-full max-w-[860px] gap-4 md:grid-cols-2">
      {days.slice(first, first + 2).map((d, i) => (
        <div key={d.day} className={`rounded-2xl border-s-4 bg-bg p-4 ${TONE[d.state]}`}>
          <p className="text-sm text-fg-muted">
            {i === 0 ? 'Today' : 'Tomorrow'}, {labels[d.day]}
          </p>
          <p className="mt-1 text-xl font-extrabold">{d.word}</p>
          <p className="mt-1">{d.why}.</p>
        </div>
      ))}
    </div>
  )
}
