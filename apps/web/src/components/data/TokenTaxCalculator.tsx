'use client'

import { useState } from 'react'
import { CAR_ROWS, TOKEN, rs, tokenTax } from '@/lib/token-tax-punjab'

/** Punjab token tax calculator 2026-27: engine size + invoice price + filer status -> what to pay this year (official Excise rates). */
export function TokenTaxCalculator({ isUr }: { isUr: boolean }) {
  const rows = CAR_ROWS.filter((r) => r.incomeFiler !== null)
  const [idx, setIdx] = useState(rows.findIndex((r) => r.en === '1300cc'))
  const [price, setPrice] = useState(5_000_000)
  const [filer, setFiler] = useState(true)
  const [early, setEarly] = useState(false)
  const row = rows[idx] ?? rows[0]!
  const pct = !('rs' in row.token)
  const lifetime = 'rs' in row.token && row.token.lifetime
  const token = tokenTax(row, price)
  const tokenDue = early && !lifetime ? token * (1 - TOKEN.rebatePct / 100) : token
  const income = (filer ? row.incomeFiler : row.incomeNonFiler) ?? 0
  const total = tokenDue + income + row.professional
  const sel = 'rounded-lg border border-border bg-bg px-3 py-2'
  return (
    <div className="rounded-2xl border border-border bg-surface p-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="flex flex-col gap-1 text-sm font-semibold">
          {isUr ? 'انجن' : 'Engine size'}
          <select className={sel} value={idx} onChange={(e) => setIdx(Number(e.target.value))}>
            {rows.map((r, i) => (
              <option key={r.en} value={i}>
                {isUr ? r.ur : r.en}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-sm font-semibold">
          {isUr ? 'گاڑی کی انوائس قیمت (روپے)' : 'Invoice price of the car (Rs)'}
          <input
            className={sel}
            type="number"
            inputMode="numeric"
            min={0}
            step={100000}
            value={price}
            disabled={!pct}
            onChange={(e) => setPrice(Math.max(0, Number(e.target.value) || 0))}
          />
        </label>
        <label className="flex items-center gap-2 text-sm font-semibold">
          <input type="checkbox" checked={filer} onChange={(e) => setFiler(e.target.checked)} />
          {isUr ? 'میں فائلر ہوں (ATL میں)' : 'I am a filer (on the ATL)'}
        </label>
        <label className="flex items-center gap-2 text-sm font-semibold">
          <input type="checkbox" checked={early} onChange={(e) => setEarly(e.target.checked)} disabled={lifetime} />
          {isUr ? `${TOKEN.rebateBy} تک پورا سال (${TOKEN.rebatePct}٪ رعایت)` : `Paying the whole year by ${TOKEN.rebateBy} (${TOKEN.rebatePct}% rebate)`}
        </label>
      </div>
      <dl className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4" aria-live="polite">
        <div>
          <dt className="text-xs text-fg-muted">{isUr ? 'ٹوکن ٹیکس' : 'Token tax'}</dt>
          <dd className="text-lg font-bold">
            {rs(tokenDue)}
            {lifetime ? <span className="block text-xs font-normal text-fg-muted">{isUr ? 'لائف ٹائم، ایک بار' : 'lifetime, once'}</span> : null}
          </dd>
        </div>
        <div>
          <dt className="text-xs text-fg-muted">{isUr ? 'انکم ٹیکس' : 'Income tax'}</dt>
          <dd className="text-lg font-bold">{rs(income)}</dd>
        </div>
        <div>
          <dt className="text-xs text-fg-muted">{isUr ? 'پروفیشنل ٹیکس' : 'Professional tax'}</dt>
          <dd className="text-lg font-bold">{rs(row.professional)}</dd>
        </div>
        <div>
          <dt className="text-xs text-fg-muted">{isUr ? 'کل' : 'Total this year'}</dt>
          <dd className="text-xl font-extrabold text-accent">{rs(total)}</dd>
        </div>
      </dl>
      <p className="mt-3 text-xs text-fg-muted">
        {isUr
          ? 'اندازہ پنجاب ایکسائز کے 2026-27 ریٹ سے۔ اصل رقم ePay Punjab پر اپنی گاڑی کا نمبر ڈال کر دیکھیں۔'
          : 'An estimate from the Punjab Excise 2026-27 rates. The exact bill for your car is on ePay Punjab with its registration number.'}
      </p>
    </div>
  )
}
