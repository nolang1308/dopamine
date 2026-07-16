import { useEffect, useState } from 'react'
import { time, AbsoluteTime } from './time'

export function useTime(): AbsoluteTime {
  const [snapshot, setSnapshot] = useState<AbsoluteTime>(time.get)

  useEffect(() => {
    const unsubscribe = time.subscribe(() => setSnapshot(time.get()))
    return () => { unsubscribe() }
  }, [])

  return snapshot
}

export function formatAbsoluteTime(t: AbsoluteTime): string {
  const period = t.hour < 12 ? '오전' : '오후'
  const displayHour = t.hour % 12 === 0 ? 12 : t.hour % 12
  const mm = String(t.minute).padStart(2, '0')
  return `${period} ${displayHour}:${mm}`
}
