'use client'

import { usePathname, useRouter } from 'next/navigation'

export default function MonthPicker({ months }: { months: { slug: string; title: string }[] }) {
  const pathname = usePathname()
  const router = useRouter()
  const currentMonth = months.find(month => pathname === `/meses/${month.slug}`)

  return (
    <select
      className="month-picker"
      aria-label="Elegir mes del álbum"
      value={currentMonth?.slug ?? ''}
      onChange={event => router.push(`/meses/${event.target.value}`)}
    >
      <option value="" disabled>Elegir mes</option>
      {months.map(month => <option key={month.slug} value={month.slug}>{month.title}</option>)}
    </select>
  )
}
