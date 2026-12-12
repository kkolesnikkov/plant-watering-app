import { useEffect, useState } from 'react'
import { todayISO } from '../lib/date'

/** Сегодняшняя дата, которая обновляется в полночь и при возврате на вкладку. */
export function useToday(): string {
  const [today, setToday] = useState(todayISO)

  useEffect(() => {
    const refresh = () =>
      setToday((previous) => {
        const next = todayISO()
        return next === previous ? previous : next
      })

    const handleVisibility = () => {
      if (!document.hidden) refresh()
    }

    document.addEventListener('visibilitychange', handleVisibility)
    window.addEventListener('focus', refresh)
    const timer = window.setInterval(refresh, 60_000)

    return () => {
      document.removeEventListener('visibilitychange', handleVisibility)
      window.removeEventListener('focus', refresh)
      window.clearInterval(timer)
    }
  }, [])

  return today
}
