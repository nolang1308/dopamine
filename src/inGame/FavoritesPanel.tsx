import React, { useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import './FavoritesPanel.scss'
import Tooltip from '../components/Tooltip/Tooltip'

const PANEL_TOOLTIP = '즐겨찾기 목록입니다.\n아이콘을 클릭하여 앱을 열 수 있습니다.'
const HEADER_HEIGHT = 64

export interface FavoriteItem {
  id: string
  imageUrl: string
  name: string
  tooltip?: string
  locked: boolean
  unlockCost?: number
}

interface Props {
  items: FavoriteItem[]
  onItemClick: (id: string) => void
}

export default function FavoritesPanel({ items, onItemClick }: Props) {
  const [open, setOpen] = useState(false)
  const [y, setY] = useState(160)
  const yRef = useRef(160)
  const elRef = useRef<HTMLDivElement>(null)
  const movedRef = useRef(false)
  const [hoveredId, setHoveredId] = useState<string | null>(null)
  const [panelHovered, setPanelHovered] = useState(false)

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

  const rect = elRef.current?.getBoundingClientRect()

  return (
    <div
      ref={elRef}
      className={`fav-panel${open ? ' fav-panel--open' : ''}`}
      style={{ top: y }}
    >
      <button
        className="fav-panel__tab"
        onPointerDown={handlePointerDown}
        onClick={handleTabClick}
        onPointerEnter={() => setPanelHovered(true)}
        onPointerLeave={() => setPanelHovered(false)}
      >
        {open ? '>' : '<'}
      </button>

      <div className="fav-panel__body">
        <div className="fav-panel__title">즐겨찾기</div>
        <div className="fav-panel__list">
          {items.map(item => {
            const isHovered = hoveredId === item.id
            return (
              <div
                key={item.id}
                className={`fav-panel__item${item.locked ? ' fav-panel__item--locked' : ''}`}
                onClick={e => { e.stopPropagation(); onItemClick(item.id) }}
                onMouseEnter={() => setHoveredId(item.id)}
                onMouseLeave={() => setHoveredId(null)}
              >
                <div className="fav-panel__item-icon-wrap">
                  <img src={item.imageUrl} alt={item.name} className="fav-panel__item-icon" />
                  {item.locked && <span className="fav-panel__item-lock">🔒</span>}
                </div>
                <span className="fav-panel__item-name">{item.name}</span>

                {item.unlockCost != null && (
                  <span className={`fav-panel__item-cost${item.locked ? '' : ' fav-panel__item-cost--unlocked'}`}>
                    {item.locked ? `₩${(item.unlockCost / 10000).toFixed(0)}만원` : '해금됨'}
                  </span>
                )}

                {isHovered && (
                  <div className="fav-panel__tooltip">
                    <span className="fav-panel__tooltip-name">{item.name}</span>
                    {item.tooltip && (
                      <span className="fav-panel__tooltip-desc">{item.tooltip}</span>
                    )}
                    {item.locked && item.unlockCost != null && (
                      <span className="fav-panel__tooltip-cost">
                        해금 비용: ₩{item.unlockCost.toLocaleString()}원
                      </span>
                    )}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      </div>

      {panelHovered && rect && createPortal(
        <div style={{
          position: 'fixed',
          top: rect.top + rect.height / 2,
          right: window.innerWidth - rect.left + 12,
          transform: 'translateY(-50%)',
          zIndex: 1100,
          pointerEvents: 'none',
          whiteSpace: 'nowrap',
        }}>
          <Tooltip text={PANEL_TOOLTIP} visible={panelHovered} direction="left" />
        </div>,
        document.body
      )}
    </div>
  )
}
