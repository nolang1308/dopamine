import { useEffect, useState } from 'react'
import './FatigueBlur.scss'
import { useTime } from '../useTime'
import type { InventoryItem } from '../data/items'

const ORB_COUNT = 5
const FADE_MS = 1600

interface OrbState {
  x: number
  y: number
  visible: boolean
}

function randomPos(): { x: number; y: number } {
  return {
    x: Math.random() * window.innerWidth,
    y: Math.random() * window.innerHeight,
  }
}

interface Props {
  activeItems: InventoryItem[]
}

export default function FatigueBlur({ activeItems }: Props) {
  const t = useTime()
  const suppressed = activeItems.some(item =>
    item.durationGs !== undefined &&
    item.usedAtGs !== undefined &&
    t.totalGameSeconds - item.usedAtGs < item.durationGs
  )
  const [orbs, setOrbs] = useState<OrbState[]>(() =>
    Array.from({ length: ORB_COUNT }, () => ({ ...randomPos(), visible: false }))
  )

  useEffect(() => {
    const timers: ReturnType<typeof setTimeout>[] = []

    function cycleOrb(index: number, delay: number) {
      const t0 = setTimeout(function start() {
        const pos = randomPos()
        setOrbs(prev => prev.map((o, i) => i === index ? { ...pos, visible: true } : o))

        const holdTime = 800 + Math.random() * 1200
        const t1 = setTimeout(() => {
          setOrbs(prev => prev.map((o, i) => i === index ? { ...o, visible: false } : o))

          const t2 = setTimeout(start, FADE_MS + 300 + Math.random() * 600)
          timers.push(t2)
        }, FADE_MS + holdTime)
        timers.push(t1)
      }, delay)
      timers.push(t0)
    }

    for (let i = 0; i < ORB_COUNT; i++) {
      cycleOrb(i, i * 700 + Math.random() * 500)
    }

    return () => timers.forEach(clearTimeout)
  }, [])

  if (suppressed) return null

  return (
    <div className="fatigue-blur">
      {orbs.map((orb, i) => (
        <div
          key={i}
          className="fatigue-blur__orb"
          style={{ left: orb.x, top: orb.y, opacity: orb.visible ? 1 : 0 }}
        />
      ))}
    </div>
  )
}
