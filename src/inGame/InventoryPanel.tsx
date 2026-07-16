import React, { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import './InventoryPanel.scss'
import Tooltip from '../components/Tooltip/Tooltip'
export type { InventoryItem } from '../data/items'
import type { InventoryItem } from '../data/items'

const PANEL_TOOLTIP = '보유 중인 아이템 목록입니다.\n아이템을 클릭하면 사용할 수 있습니다.'

interface Props {
  items: InventoryItem[]
  onUse?: (item: InventoryItem) => void
}

const HEADER_HEIGHT = 64
const MAX_SLOTS = 6

export default function InventoryPanel({ items, onUse }: Props) {
  const [open, setOpen] = useState(false)
  const [y, setY] = useState(160)
  const yRef = useRef(160)
  const elRef = useRef<HTMLDivElement>(null)
  const movedRef = useRef(false)
  const [hoveredIdx, setHoveredIdx]   = useState<number | null>(null)
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null)
  const [panelHovered, setPanelHovered] = useState(false)

  // 패널 바깥 클릭 시 선택 해제
  useEffect(() => {
    function onOutsideClick() { setSelectedIdx(null) }
    document.addEventListener('click', onOutsideClick)
    return () => document.removeEventListener('click', onOutsideClick)
  }, [])

  function handlePointerDown(e: React.PointerEvent) {
    e.stopPropagation()
    movedRef.current = false
    const startClientY = e.clientY
    const startY = yRef.current

    function onMove(ev: PointerEvent) {
      if (Math.abs(ev.clientY - startClientY) > 4) movedRef.current = true
      const h = elRef.current ? elRef.current.offsetHeight : 0
      const maxY = window.innerHeight - HEADER_HEIGHT - h
      const next = Math.max(0, Math.min(maxY, startY + ev.clientY - startClientY))
      yRef.current = next
      setY(next)
    }

    function onUp() {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
    }

    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
  }

  function handleTabClick() {
    if (movedRef.current) return
    setOpen(v => !v)
  }

  function handleSlotClick(e: React.MouseEvent, i: number, item: InventoryItem | undefined) {
    if (!item) return
    e.stopPropagation()
    setSelectedIdx(prev => prev === i ? null : i)
  }

  function handleUseClick(e: React.MouseEvent, item: InventoryItem) {
    e.stopPropagation()
    setSelectedIdx(null)
    onUse?.(item)
  }

  return (
    <div
      ref={elRef}
      className={`inv-panel${open ? ' inv-panel--open' : ''}`}
      style={{ top: y }}
    >
      <div className="inv-panel__body">
        <div className="inv-panel__title">
          보유 아이템
          <span className="inv-panel__count">{items.length}/{MAX_SLOTS}</span>
        </div>
        <div className="inv-panel__slots">
          {Array.from({ length: MAX_SLOTS }).map((_, i) => {
            const item = items[i]
            const isSelected = selectedIdx === i
            return (
              <div
                key={i}
                className={`inv-panel__slot${item ? ' inv-panel__slot--filled' : ''}${isSelected ? ' inv-panel__slot--selected' : ''}`}
                onMouseEnter={() => item && setHoveredIdx(i)}
                onMouseLeave={() => setHoveredIdx(null)}
                onClick={e => handleSlotClick(e, i, item)}
              >
                {item ? (
                  <div key={item.id} className="inv-panel__slot-inner">
                    {item.icon
                      ? <img src={item.icon} className="inv-panel__slot-icon" alt={item.name} />
                      : <span className="inv-panel__slot-glyph">{item.glyph}</span>
                    }
                    <span className="inv-panel__slot-name">{item.name}</span>
                  </div>
                ) : (
                  <span className="inv-panel__slot-empty">빈 슬롯</span>
                )}

                {/* 사용 버튼 오버레이 */}
                {item && isSelected && (
                  <button
                    className="inv-panel__use-btn"
                    onClick={e => handleUseClick(e, item)}
                  >
                    사용
                  </button>
                )}

                {/* 툴팁 */}
                {item && !isSelected && hoveredIdx === i && (
                  <div className="inv-panel__tooltip">
                    <span className="inv-panel__tooltip-name">{item.name}</span>
                    <span className="inv-panel__tooltip-desc">{item.desc}</span>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      </div>

      <button
        className="inv-panel__tab"
        onPointerDown={handlePointerDown}
        onClick={handleTabClick}
        onPointerEnter={() => setPanelHovered(true)}
        onPointerLeave={() => setPanelHovered(false)}
      >
        {open ? '<' : '>'}
      </button>

      {panelHovered && elRef.current && createPortal(
        <div style={{
          position: 'fixed',
          top: elRef.current.getBoundingClientRect().top + elRef.current.getBoundingClientRect().height / 2,
          left: elRef.current.getBoundingClientRect().right + 12,
          transform: 'translateY(-50%)',
          zIndex: 1100,
          pointerEvents: 'none',
          whiteSpace: 'nowrap',
        }}>
          <Tooltip text={PANEL_TOOLTIP} visible={panelHovered} direction="right" />
        </div>,
        document.body
      )}
    </div>
  )
}
