import { useRef, useState } from 'react'

const HEADER_HEIGHT = 64

export function useDraggable(initial: { x: number; y: number }) {
  const [pos, setPos]               = useState(initial)
  const [isDragging, setIsDragging] = useState(false)
  const posRef  = useRef(initial)
  const elRef   = useRef<HTMLElement | null>(null)

  function startDrag(clientX: number, clientY: number) {
    const startX = clientX - posRef.current.x
    const startY = clientY - posRef.current.y
    setIsDragging(true)

    function onMove(e: PointerEvent) {
      const el = elRef.current
      const w  = el ? el.offsetWidth  : 0
      const h  = el ? el.offsetHeight : 0
      const maxX = window.innerWidth  - w
      const maxY = window.innerHeight - HEADER_HEIGHT - h
      const next = {
        x: Math.max(0, Math.min(maxX, e.clientX - startX)),
        y: Math.max(0, Math.min(maxY, e.clientY - startY)),
      }
      posRef.current = next
      setPos(next)
    }
    function onUp() {
      setIsDragging(false)
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
    }
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
  }

  return { pos, isDragging, startDrag, elRef }
}
