import { useCallback, useEffect, useRef, useState } from 'react'
import './Header.scss'
import { useTime } from '../useTime'
import { time } from '../time'
import type { InventoryItem } from '../data/items'

const SPEEDS = [2, 10, 100]

interface HeaderProps {
  assets: number
  onPhone?: () => void
  onSleep?: () => void
  pendingFine?: number | null
  onFineClick?: () => void
  activeItems?: InventoryItem[]
  activeItemSlotRef?: React.RefCallback<HTMLDivElement>
  onActiveItemClick?: (item: InventoryItem) => void
}

function Header({ assets, onPhone, onSleep, pendingFine, onFineClick, activeItems = [], activeItemSlotRef, onActiveItemClick }: HeaderProps) {
  const [speed, setSpeed] = useState(1)
  const [hoveredItemId, setHoveredItemId] = useState<string | null>(null)

  const handleSpeed = useCallback((n: number) => {
    const next = speed === n ? 1 : n
    time.setSpeed(next)
    setSpeed(next)
  }, [speed])
  const t = useTime()
  const [displayAssets, setDisplayAssets] = useState(assets)
  const displayRef = useRef(assets)
  const rafRef = useRef<number | null>(null)

  useEffect(() => {
    const fromVal = displayRef.current
    const toVal = assets
    if (fromVal === toVal) return

    if (rafRef.current !== null) cancelAnimationFrame(rafRef.current)

    const startTime = performance.now()
    const diff = toVal - fromVal
    const duration = Math.min(1500, Math.abs(diff))

    function tick(now: number) {
      const elapsed = now - startTime
      const progress = Math.min(elapsed / duration, 1)
      const eased = 1 - Math.pow(1 - progress, 3)
      const current = Math.round(fromVal + diff * eased)
      displayRef.current = current
      setDisplayAssets(current)
      if (progress < 1) {
        rafRef.current = requestAnimationFrame(tick)
      }
    }

    rafRef.current = requestAnimationFrame(tick)
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current)
    }
  }, [assets])

  const period = t.hour < 12 ? '오전' : '오후'
  const displayHour = t.hour % 12 === 0 ? 12 : t.hour % 12
  const mm = String(t.minute).padStart(2, '0')

  const gameDay = new Date(2026, 11, 1)
  gameDay.setDate(gameDay.getDate() + t.day - 1)
  // const dateLabel = `${gameDay.getFullYear()}. ${String(gameDay.getMonth() + 1).padStart(2, '0')}. ${String(gameDay.getDate()).padStart(2, '0')}.`

  return (
    <>
    <header className="header">
      <div className="header__left">
        <div className="header__assets">
          <span className="header__assets-label">보유자산</span>
          <span className="header__assets-value">₩{displayAssets.toLocaleString()}</span>
        </div>

        {pendingFine != null && (
          <button className="header__fine" onClick={onFineClick}>
            <span className="header__fine-label">벌금</span>
            <span className="header__fine-value">₩{pendingFine.toLocaleString()}</span>
          </button>
        )}
      </div>

      <div className="header__time">

        <span className="header__time-period">{period}</span>
        <span className="header__time-clock">{displayHour}:{mm}</span>
        {/*<span className="header__time-sep">·</span>*/}
        {/*<span className="header__time-date">{dateLabel}</span>*/}
        {/*<span className="header__time-sep">·</span>*/}</div>

      <div className="header__right">
        {/* 활성 아이템 컨테이너 — fly 목표 위치 계산용 ref 연결 */}
        <div ref={activeItemSlotRef} className="header__active-items">
          {activeItems.map(item => {
            const hasDuration = item.durationGs !== undefined && item.usedAtGs !== undefined
            const elapsedGs   = hasDuration ? t.totalGameSeconds - item.usedAtGs! : 0
            const remainingGs = hasDuration ? Math.max(0, item.durationGs! - elapsedGs) : null
            const remainingRatio = hasDuration ? remainingGs! / item.durationGs! : null
            const remainHours   = remainingGs !== null ? Math.floor(remainingGs / 3600) : 0
            const remainMinutes = remainingGs !== null ? Math.floor((remainingGs % 3600) / 60) : 0
            const isHovered = hoveredItemId === item.id
            return (
              <div
                key={item.id}
                className="header__active-item-wrap"
                onMouseEnter={() => setHoveredItemId(item.id)}
                onMouseLeave={() => setHoveredItemId(null)}
              >
                <div
                  className={`header__active-item${item.savedValue !== undefined ? ' header__active-item--clickable' : ''}`}
                  onClick={() => onActiveItemClick?.(item)}
                >
                  {item.icon
                    ? <img src={item.icon} alt={item.name} className="header__active-item-img" />
                    : <span className="header__active-item-glyph">{item.glyph}</span>
                  }
                </div>
                {remainingRatio !== null && (
                  <div className="header__active-item-timer">
                    <div
                      className="header__active-item-timer-fill"
                      style={{ width: `${remainingRatio * 100}%` }}
                    />
                  </div>
                )}
                {isHovered && (
                  <div className="header__active-item-tooltip">
                    <span className="header__active-item-tooltip-name">{item.name}</span>
                    <span className="header__active-item-tooltip-desc">{item.desc}</span>
                    {remainingGs !== null && (
                      <span className="header__active-item-tooltip-time">
                        남은 시간 {remainHours}시간 {remainMinutes}분
                      </span>
                    )}
                  </div>
                )}
              </div>
            )
          })}
        </div>

        <div className="header__speeds">
          {SPEEDS.map(n => (
            <button
              key={n}
              className={`header__speed-btn ${speed === n ? 'header__speed-btn--active' : ''}`}
              onClick={() => handleSpeed(n)}
            >
              {n}×
            </button>
          ))}
        </div>
        <button className="header__phone-btn" onClick={onPhone} aria-label="전화">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M6.6 10.8C7.8 13.2 9.8 15.2 12.2 16.4L14 14.6C14.2 14.4 14.6 14.4 14.8 14.6C15.8 15 16.8 15.2 18 15.2C18.4 15.2 18.8 15.6 18.8 16V18C18.8 18.4 18.4 18.8 18 18.8C10.4 18.8 4.2 12.6 4.2 5C4.2 4.6 4.6 4.2 5 4.2H7C7.4 4.2 7.8 4.6 7.8 5C7.8 6.2 8 7.2 8.4 8.2C8.6 8.4 8.6 8.8 8.4 9L6.6 10.8Z" fill="currentColor"/>
          </svg>
        </button>
      </div>
    </header>
    <div className={`header__sleep-notification${(t.hour >= 22 || t.hour < 6) ? ' header__sleep-notification--visible' : ''}`}>
      <button className="header__sleep-btn" onClick={onSleep}>
        수면
      </button>
    </div>
    </>
  )
}

export default Header
