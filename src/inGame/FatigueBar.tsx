import React, { useState } from 'react'
import { createPortal } from 'react-dom'
import './FatigueBar.scss'
import Tooltip from '../components/Tooltip/Tooltip'
import { useDraggable } from './useDraggable'
import { clampFatigue, fatigueColor } from './fatigue'

const TOOLTIP_TEXT = '현재 피로도를 나타냅니다.\n피로도가 높아지면 집중력이 떨어집니다.'
const BAR_WIDTH = 300

interface Props {
  value: number // 0–100
}

export default function FatigueBar({ value }: Props) {
  const clamped = clampFatigue(value)
  const [hovered, setHovered] = useState(false)
  const { pos, isDragging, startDrag, elRef } = useDraggable({
    x: 20,
    y: 120,
  })

  const tipDir = (pos.x + BAR_WIDTH / 2) < window.innerWidth / 2 ? 'right' : 'left'
  const rect = (elRef as React.RefObject<HTMLDivElement>).current?.getBoundingClientRect()
  const tipY = rect ? rect.top + rect.height / 2 : 0
  const tipStyle: React.CSSProperties = tipDir === 'right'
    ? { position: 'fixed', top: tipY, left: (rect?.right ?? 0) + 12, transform: 'translateY(-50%)', zIndex: 1100, pointerEvents: 'none', whiteSpace: 'nowrap' }
    : { position: 'fixed', top: tipY, right: window.innerWidth - (rect?.left ?? 0) + 12, transform: 'translateY(-50%)', zIndex: 1100, pointerEvents: 'none', whiteSpace: 'nowrap' }

  const color = fatigueColor(clamped)

  return (
    <div
      ref={elRef as React.RefObject<HTMLDivElement>}
      className={`fatigue-bar${isDragging ? ' fatigue-bar--dragging' : ''}`}
      style={{ left: pos.x, top: pos.y }}
      onPointerDown={e => { e.stopPropagation(); startDrag(e.clientX, e.clientY) }}
      onPointerEnter={() => setHovered(true)}
      onPointerLeave={() => setHovered(false)}
    >
      <div className="fatigue-bar__header">
        <span className="fatigue-bar__title">피로도</span>
        {/*<span className="fatigue-bar__status" style={{ color }}>*/}
        {/*  {fatigueLabel(clamped)}*/}
        {/*</span>*/}
        <span className="fatigue-bar__percent" style={{ color }}>{clamped.toFixed(1)}%</span>
      </div>
      <div className="fatigue-bar__track">
        <div
          className="fatigue-bar__fill"
          style={{ width: `${clamped}%`, background: color }}
        />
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
