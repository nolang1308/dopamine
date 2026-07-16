import { useState } from 'react'
import { createPortal } from 'react-dom'
import { useTime } from '../../useTime'
import { gameEvents } from '../../events'
import Tooltip from '../../components/Tooltip/Tooltip'
import './CalendarApp.scss'

const START_DATE = new Date(2026, 11, 1) // 게임 1일차 = 2026-12-01

function dateToGameDay(year: number, month: number, day: number): number {
  const date = new Date(year, month, day)
  return Math.floor((date.getTime() - START_DATE.getTime()) / 86400000) + 1
}

const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토']
const WEEKDAY_LABELS = ['일요일', '월요일', '화요일', '수요일', '목요일', '금요일', '토요일']

function gameDate(day: number): Date {
  const d = new Date(START_DATE)
  d.setDate(d.getDate() + day - 1)
  return d
}

function daysInMonth(year: number, month: number) {
  return new Date(year, month + 1, 0).getDate()
}

interface HoveredCell {
  rect: DOMRect
  text: string
  colIndex: number
  rowIndex: number
  totalRows: number
}

function CalendarApp() {
  const t = useTime()
  const today = gameDate(t.day)

  const [viewYear, setViewYear] = useState(() => today.getFullYear())
  const [viewMonth, setViewMonth] = useState(() => today.getMonth())
  const [hoveredCell, setHoveredCell] = useState<HoveredCell | null>(null)

  function prevMonth() {
    if (viewMonth === 0) { setViewYear(y => y - 1); setViewMonth(11) }
    else setViewMonth(m => m - 1)
  }

  function nextMonth() {
    if (viewMonth === 11) { setViewYear(y => y + 1); setViewMonth(0) }
    else setViewMonth(m => m + 1)
  }

  const firstWeekday = new Date(viewYear, viewMonth, 1).getDay()
  const totalDays = daysInMonth(viewYear, viewMonth)
  const cells: (number | null)[] = [
    ...Array(firstWeekday).fill(null),
    ...Array.from({ length: totalDays }, (_, i) => i + 1),
  ]
  while (cells.length % 7 !== 0) cells.push(null)
  const totalRows = Math.ceil(cells.length / 7)

  const isToday = (d: number) =>
    today.getFullYear() === viewYear &&
    today.getMonth() === viewMonth &&
    today.getDate() === d

  const isChristmas = (d: number) => viewMonth === 11 && d === 25

  const monthNames = ['1월', '2월', '3월', '4월', '5월', '6월',
    '7월', '8월', '9월', '10월', '11월', '12월']

  function buildTooltipText(d: number, colIndex: number): string {
    const lines: string[] = []
    const dow = WEEKDAY_LABELS[colIndex]
    lines.push(`${viewYear}년 ${viewMonth + 1}월 ${d}일 ${dow}`)
    if (isToday(d)) lines.push('오늘')
    if (isChristmas(d)) lines.push('크리스마스')
    const gameDay = dateToGameDay(viewYear, viewMonth, d)
    const event = gameEvents.get(gameDay)
    if (event) lines.push(`${event} 날입니다. \n매우 큰 지출이 발생하는 날입니다.`)
    return lines.join('\n')
  }

  // 툴팁 방향: 아래 2행이면 위쪽, 나머지는 아래쪽
  function tooltipDirection(rowIndex: number, totalRows: number): 'up' | 'down' {
    return rowIndex >= totalRows - 2 ? 'up' : 'down'
  }

  return (
    <div className="calendar-app">
      <div className="calendar-app__nav">
        <button className="calendar-app__nav-btn" onClick={prevMonth}>&#8249;</button>
        <span className="calendar-app__title">{viewYear}년 {monthNames[viewMonth]}</span>
        <button className="calendar-app__nav-btn" onClick={nextMonth}>&#8250;</button>
      </div>

      <div className="calendar-app__weekdays">
        {WEEKDAYS.map(w => (
          <div key={w} className={`calendar-app__weekday ${w === '일' ? 'calendar-app__weekday--sun' : w === '토' ? 'calendar-app__weekday--sat' : ''}`}>
            {w}
          </div>
        ))}
      </div>

      <div className="calendar-app__grid">
        {cells.map((d, i) => {
          const event = d !== null ? gameEvents.get(dateToGameDay(viewYear, viewMonth, d)) : undefined
          const christmas = d !== null && isChristmas(d)
          const colIndex = i % 7
          const rowIndex = Math.floor(i / 7)
          return (
            <div
              key={i}
              className={[
                'calendar-app__cell',
                d === null ? 'calendar-app__cell--empty' : '',
                d !== null && colIndex === 0 ? 'calendar-app__cell--sun' : '',
                d !== null && colIndex === 6 ? 'calendar-app__cell--sat' : '',
                d !== null && isToday(d) ? 'calendar-app__cell--today' : '',
                christmas ? 'calendar-app__cell--christmas' : '',
                event ? 'calendar-app__cell--has-event' : '',
                d !== null ? 'calendar-app__cell--hoverable' : '',
              ].join(' ')}
              onMouseEnter={d !== null ? e => {
                const rect = (e.currentTarget as HTMLElement).getBoundingClientRect()
                setHoveredCell({
                  rect,
                  text: buildTooltipText(d, colIndex),
                  colIndex,
                  rowIndex,
                  totalRows,
                })
              } : undefined}
              onMouseLeave={d !== null ? () => setHoveredCell(null) : undefined}
            >
              {d ?? ''}
              {christmas && <span className="calendar-app__cell-label">크리스마스</span>}
              {event && <span className="calendar-app__cell-label calendar-app__cell-label--event">{event}</span>}
            </div>
          )
        })}
      </div>

      <div className="calendar-app__footer">
        Day {t.day} &nbsp;·&nbsp; {today.getFullYear()}. {String(today.getMonth() + 1).padStart(2, '0')}. {String(today.getDate()).padStart(2, '0')}.
      </div>

      {hoveredCell && createPortal(
        (() => {
          const dir = tooltipDirection(hoveredCell.rowIndex, hoveredCell.totalRows)
          const { rect } = hoveredCell
          const style: React.CSSProperties = dir === 'down'
            ? { position: 'fixed', top: rect.bottom + 10, left: rect.left + rect.width / 2, transform: 'translateX(-50%)', zIndex: 9999, pointerEvents: 'none' }
            : { position: 'fixed', bottom: window.innerHeight - rect.top + 10, left: rect.left + rect.width / 2, transform: 'translateX(-50%)', zIndex: 9999, pointerEvents: 'none' }
          return (
            <div style={style}>
              <Tooltip text={hoveredCell.text} visible direction={dir} />
            </div>
          )
        })(),
        document.body
      )}
    </div>
  )
}

export default CalendarApp
