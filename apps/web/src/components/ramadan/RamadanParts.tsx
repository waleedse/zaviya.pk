import Link from 'next/link'
import { shortDay, weekday } from '@/lib/pk-dates-2027'
import { formatClock, type PkCity } from '@/lib/prayer-times'
import { fastRows, firstFasts, RAMADAN_CITIES, ramadanCityName, ramadanCityPath } from '@/lib/ramadan-2027'

const cell = 'py-2 pe-3'

/** The month for one city. While the moon is awaited each date carries both possible fast numbers. */
export function FastTable({ city }: { city: PkCity }) {
  const starts = firstFasts()
  return (
    <div className="mt-3 overflow-x-auto">
      <table className="w-full text-[0.95rem]">
        <caption className="sr-only">Sehri and iftar times in {ramadanCityName(city)}, Ramadan 2027</caption>
        <thead>
          <tr className="border-b border-border text-start text-fg-muted">
            <th className={`${cell} text-start`}>Date</th>
            <th className={`${cell} text-start`}>Sehri ends</th>
            <th className={`${cell} text-start`}>Iftar</th>
            {starts.map((s) => (
              <th key={s} className={`${cell} text-start`}>
                {starts.length > 1 ? `Roza, if 1st is ${shortDay(s).replace('February', 'Feb')}` : 'Roza'}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {fastRows(city).map((r) => (
            <tr key={r.date} className="border-b border-border">
              <td className={`${cell} whitespace-nowrap`}>
                {weekday(r.date).slice(0, 3)} {shortDay(r.date).replace('February', 'Feb')}
              </td>
              <td className={`${cell} whitespace-nowrap font-semibold`}>{formatClock(r.sehri)}</td>
              <td className={`${cell} whitespace-nowrap font-semibold`}>{formatClock(r.iftar)}</td>
              {r.roza.map((n, i) => (
                <td key={starts[i]} className={cell}>
                  {n ?? '-'}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export function CityLinks({ current }: { current?: string }) {
  return (
    <ul className="mt-3 flex flex-wrap gap-2">
      {RAMADAN_CITIES.filter((c) => c.slug !== current).map((c) => (
        <li key={c.slug}>
          <Link href={ramadanCityPath(c.slug)} className="inline-flex min-h-9 items-center rounded-full border border-border px-3.5 text-sm font-semibold hover:border-fg-muted">
            {ramadanCityName(c)}
          </Link>
        </li>
      ))}
    </ul>
  )
}

export function MethodNote() {
  return (
    <section>
      <h2 className="font-display text-xl font-bold">How the times are worked out</h2>
      <ul className="mt-2 list-disc space-y-2 ps-5">
        <li>Sehri ends at Fajr and iftar is at sunset (Maghrib). We calculate both for the city centre with the University of Islamic Sciences, Karachi method: Fajr when the sun is 18° below the horizon.</li>
        <li>Stop eating two or three minutes before the sehri time and wait for your local azan at iftar. A mosque timetable can differ by a few minutes.</li>
        <li>Fiqa Jafria timetables use other angles. Follow the one your own mosque gives.</li>
      </ul>
    </section>
  )
}
