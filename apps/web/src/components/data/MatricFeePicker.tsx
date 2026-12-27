'use client'
import { useState } from 'react'
import { BOARD_FEES, matricFee, type Candidate, type FeeStageName } from '@/lib/matric-admission-fee-2027'

const rs = (n: number) => `Rs ${n.toLocaleString('en-PK')}`
const field = 'mt-1 w-full rounded-xl border border-border bg-bg px-3 py-2 text-base'
const STAGES: { id: FeeStageName; label: string }[] = [
  { id: 'single', label: 'Single fee' },
  { id: 'double', label: 'Double fee' },
  { id: 'triple', label: 'Triple fee' },
]

/** Board, class and candidate type to the total of the notice; works in the browser. */
export function MatricFeePicker({ names, current }: { names: Record<string, string>; current?: FeeStageName }) {
  const [slug, setSlug] = useState(BOARD_FEES[0]!.slug)
  const [cls, setCls] = useState<0 | 1 | 2>(1)
  const [who, setWho] = useState<Candidate>('regular')
  const [first, setFirst] = useState(false)
  const b = BOARD_FEES.find((x) => x.slug === slug) ?? BOARD_FEES[0]!
  const extra = who === 'private' && first ? (b.registration ?? 0) : 0
  return (
    <div className="mt-3 rounded-2xl border border-border bg-surface p-5">
      <div className="grid gap-4 md:grid-cols-3">
        <label className="text-sm font-semibold">
          Board
          <select className={field} value={slug} onChange={(e) => setSlug(e.target.value)}>
            {BOARD_FEES.map((x) => (
              <option key={x.slug} value={x.slug}>
                {names[x.slug]}
              </option>
            ))}
          </select>
        </label>
        <label className="text-sm font-semibold">
          Class
          <select className={field} value={cls} onChange={(e) => setCls(Number(e.target.value) as 0 | 1 | 2)}>
            <option value={0}>9th class</option>
            <option value={1}>10th class</option>
            <option value={2}>9th and 10th together</option>
          </select>
        </label>
        <label className="text-sm font-semibold">
          Candidate
          <select className={field} value={who} onChange={(e) => setWho(e.target.value as Candidate)}>
            <option value="regular">Regular (school)</option>
            <option value="private">Private</option>
          </select>
        </label>
      </div>
      {who === 'private' && b.registration ? (
        <label className="mt-4 flex items-center gap-2 text-sm">
          <input type="checkbox" checked={first} onChange={(e) => setFirst(e.target.checked)} />
          First board exam: add {rs(b.registration)} once
        </label>
      ) : null}
      <dl className="mt-4 grid gap-3 sm:grid-cols-3" aria-live="polite">
        {STAGES.map((s) => {
          const f = matricFee(b, who, cls, s.id)
          return (
            <div key={s.id} className={`rounded-xl border p-3 ${s.id === current ? 'border-accent' : 'border-border'}`}>
              <dt className="text-sm text-fg-muted">
                {s.label}
                {s.id === current ? ' (now)' : ''}
              </dt>
              <dd className="text-xl font-bold">{f ? `${f.printed ? '' : 'about '}${rs(f.amount + extra)}` : 'Not in the notice'}</dd>
            </div>
          )
        })}
      </dl>
      <p className="mt-3 text-sm text-fg-muted">
        Science group. {b.after} {b.note ?? ''}
      </p>
    </div>
  )
}
