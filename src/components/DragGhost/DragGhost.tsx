import { useState, useEffect } from 'react'
import { createPortal } from 'react-dom'
import { finderDrag } from '../../dragState'
import './DragGhost.scss'

export default function DragGhost() {
  const [, tick] = useState(0)

  useEffect(() => {
    return finderDrag.subscribe(() => tick(n => n + 1))
  }, [])

  const item = finderDrag.item()
  const { x, y } = finderDrag.pos()

  if (!item) return null

  return createPortal(
    <>
      <div
        className="drag-ghost__overlay"
        onMouseMove={(e) => finderDrag.move(e.clientX, e.clientY)}
        onMouseUp={(e) => finderDrag.end(e.clientX, e.clientY)}
      />
      <div className="drag-ghost" style={{ left: x - 32, top: y - 32 }}>
        <img className="drag-ghost__icon" src={item.iconUrl} alt="" draggable={false} />
        <span className="drag-ghost__name">{item.name}</span>
      </div>
    </>,
    document.body
  )
}
