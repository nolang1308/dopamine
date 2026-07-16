import React, { useState } from 'react'
import './VpnWidget.scss'
import { useDraggable } from './useDraggable'
import Tooltip from '../components/Tooltip/Tooltip'

interface Props {
  on: boolean
  onToggle: () => void
}

export default function VpnWidget({ on, onToggle }: Props) {
  const { pos, isDragging, startDrag, elRef } = useDraggable({
    x: window.innerWidth - 220,
    y: 20,
  })
  const [hovered, setHovered] = useState(false)

  const elWidth = elRef.current ? (elRef.current as HTMLElement).offsetWidth : 180
  const isLeft  = (pos.x + elWidth / 2) < window.innerWidth / 2
  const tipDir  = isLeft ? 'right' : 'left'
  const tipWrapStyle: React.CSSProperties = isLeft
    ? { position: 'absolute', left: '100%', top: '50%', transform: 'translateY(-50%)', paddingLeft: 12 }
    : { position: 'absolute', right: '100%', top: '50%', transform: 'translateY(-50%)', paddingRight: 12 }
  const tipText = on
    ? 'VPN 켜져 있습니다.\n네트워크가 보호되고 있습니다.'
    : 'VPN 꺼져 있습니다.\n네트워크가 보호되지 않습니다.'

  return (
    <div
      ref={elRef as React.RefObject<HTMLDivElement>}
      className={`vpn-widget${isDragging ? ' vpn-widget--dragging' : ''}${on ? ' vpn-widget--on' : ''}`}
      style={{ left: pos.x, top: pos.y }}
      onPointerDown={e => {
        if ((e.target as HTMLElement).closest('.vpn-widget__toggle-btn')) return
        e.stopPropagation()
        startDrag(e.clientX, e.clientY)
      }}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <div className={`vpn-widget__dot${on ? ' vpn-widget__dot--on' : ''}`} />
      <div className="vpn-widget__info">
        <span className="vpn-widget__label">VPN</span>
        <span className={`vpn-widget__status${on ? ' vpn-widget__status--on' : ''}`}>
          {on ? '연결됨' : '꺼짐'}
        </span>
      </div>
      <button
        className={`vpn-widget__toggle-btn${on ? ' vpn-widget__toggle-btn--on' : ''}`}
        onClick={onToggle}
      >
        <span className="vpn-widget__toggle-knob" />
      </button>

      {!isDragging && (
        <div style={tipWrapStyle}>
          <Tooltip text={tipText} visible={hovered} direction={tipDir} />
        </div>
      )}
    </div>
  )
}
