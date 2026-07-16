import { useState } from 'react'
import './Dock.scss'

export interface DockItem {
  id: string
  imageUrl: string
  name: string
  locked: boolean
  isOpen: boolean
}

interface DockProps {
  items: DockItem[]
  onOpen: (id: string) => void
}

const BASE   = 52
const SCALES = [1.65, 1.3, 1.1]

function getScale(hoveredIdx: number | null, idx: number): number {
  if (hoveredIdx === null) return 1
  const d = Math.abs(idx - hoveredIdx)
  return SCALES[d] ?? 1
}

function Dock({ items, onOpen }: DockProps) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null)

  return (
    <div
      className="dock"
      onPointerDown={e => e.stopPropagation()}
    >
      <div className="dock__bar">
        {items.map((item, idx) => {
          const scale = getScale(hoveredIdx, idx)
          return (
            <div
              key={item.id}
              className="dock__item"
              style={{
                transform: `translateY(${-(scale - 1) * BASE * 0.5}px) scale(${scale})`,
              }}
              onPointerEnter={() => setHoveredIdx(idx)}
              onPointerLeave={() => setHoveredIdx(null)}
              onDoubleClick={() => onOpen(item.id)}
            >
              {hoveredIdx === idx && (
                <span className="dock__label">
                  {item.locked ? '???' : item.name}
                </span>
              )}
              <div className={`dock__icon-wrap${item.locked ? ' dock__icon-wrap--locked' : ''}`}>
                <img
                  src={item.imageUrl}
                  alt={item.name}
                  className="dock__icon"
                  draggable={false}
                />
              </div>
              {item.isOpen && <span className="dock__dot" />}
            </div>
          )
        })}
      </div>
    </div>
  )
}

export default Dock
