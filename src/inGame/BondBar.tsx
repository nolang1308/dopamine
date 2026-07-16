import React, { useState } from 'react'
import { createPortal } from 'react-dom'
import './BondBar.scss'
import Tooltip from '../components/Tooltip/Tooltip'
import { useDraggable } from './useDraggable'

const TOOLTIP_TEXT = '딸과의 친밀도를 나타냅니다.\n친밀도가 0이 되지 않게 조심하세요.'
const BAR_WIDTH = 300

interface BondBarProps {
  value: number // 0–100
}

function BondBar({ value }: BondBarProps) {
  const clamped = Math.max(0, Math.min(100, value))
  const [hovered, setHovered] = useState(false)
  const { pos, isDragging, startDrag, elRef } = useDraggable({ x: 20, y: 20 })

  const tipDir = (pos.x + BAR_WIDTH / 2) < window.innerWidth / 2 ? 'right' : 'left'
  const rect = elRef.current?.getBoundingClientRect()
  const tipY = rect ? rect.top + rect.height / 2 : 0
  const tipStyle: React.CSSProperties = tipDir === 'right'
    ? { position: 'fixed', top: tipY, left: (rect?.right ?? 0) + 12, transform: 'translateY(-50%)', zIndex: 1100, pointerEvents: 'none', whiteSpace: 'nowrap' }
    : { position: 'fixed', top: tipY, right: window.innerWidth - (rect?.left ?? 0) + 12, transform: 'translateY(-50%)', zIndex: 1100, pointerEvents: 'none', whiteSpace: 'nowrap' }

  return (
    <div
      ref={elRef as React.RefObject<HTMLDivElement>}
      className={`bond-bar${isDragging ? ' bond-bar--dragging' : ''}`}
      style={{ left: pos.x, top: pos.y }}
      onPointerDown={e => { e.stopPropagation(); startDrag(e.clientX, e.clientY) }}
      onPointerEnter={() => setHovered(true)}
      onPointerLeave={() => setHovered(false)}
    >
      <div className="bond-bar__header">
        <span className="bond-bar__title">딸과의 친밀도</span>
        <span className="bond-bar__percent">{clamped}%</span>
      </div>
      <div className="bond-bar__track">
        <div className="bond-bar__fill" style={{ width: `${clamped}%` }} />
      </div>
      {hovered && rect && createPortal(
        <div style={tipStyle}>
          <Tooltip text={TOOLTIP_TEXT} visible={hovered} direction={tipDir} />
        </div>,
        document.body
      )}
    </div>
  )
}

export default BondBar
