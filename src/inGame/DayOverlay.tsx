import { useEffect, useRef, useState } from 'react'
import { useTime } from '../useTime'
import { gameEvents } from '../events'
import './DayOverlay.scss'

interface ShownState {
  day: number
  id: number
}

function DayOverlay() {
  const t = useTime()
  const prevDayRef = useRef(0)
  const idRef = useRef(0)
  const [shown, setShown] = useState<ShownState | null>(null)

  useEffect(() => {
    if (t.day !== prevDayRef.current) {
      prevDayRef.current = t.day
      setShown({ day: t.day, id: idRef.current++ })
    }
  }, [t.day])

  if (!shown) return null

  const id = shown.id
  const event = gameEvents.get(shown.day)
  return (
    <div className="day-overlay" onAnimationEnd={() => setShown(prev => prev?.id === id ? null : prev)}>
      <p className="day-overlay__text">{event ?? `${shown.day}일차`}</p>
    </div>
  )
}

export default DayOverlay
