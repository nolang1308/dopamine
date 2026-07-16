import {
  useRef, useState, useCallback, useEffect,
  type ReactNode, type PointerEvent, type CSSProperties,
  type TransitionEvent,
} from 'react'
import './BrowserWindow.scss'

// ── 상수 ──────────────────────────────────────────────────────────
const HEADER_HEIGHT = 64
const DEFAULT_W     = 1300
const DEFAULT_H     = 800
const DEFAULT_TOP   = 80
const DEFAULT_LEFT  = 120
const WIN_RADIUS    = 12
const MIN_W         = 360
const MIN_H         = 260

// ── 리사이즈 핸들 정의 ─────────────────────────────────────────────
type Dir = { top?: boolean; right?: boolean; bottom?: boolean; left?: boolean }

const HANDLE_DEFS: { key: string; dir: Dir; style: CSSProperties; cursor: string }[] = [
  { key: 'n',  dir: { top: true },                 cursor: 'n-resize',  style: { top: -3,    left: 10,  right: 10,  height: 6  } },
  { key: 'ne', dir: { top: true,  right: true  },  cursor: 'ne-resize', style: { top: -3,    right: -3, width: 12,  height: 12 } },
  { key: 'e',  dir: { right: true              },  cursor: 'e-resize',  style: { top: 10,    right: -3, bottom: 10, width: 6   } },
  { key: 'se', dir: { bottom: true, right: true }, cursor: 'se-resize', style: { bottom: -3, right: -3, width: 12,  height: 12 } },
  { key: 's',  dir: { bottom: true             },  cursor: 's-resize',  style: { bottom: -3, left: 10,  right: 10,  height: 6  } },
  { key: 'sw', dir: { bottom: true, left: true  }, cursor: 'sw-resize', style: { bottom: -3, left: -3,  width: 12,  height: 12 } },
  { key: 'w',  dir: { left: true               },  cursor: 'w-resize',  style: { top: 10,    left: -3,  bottom: 10, width: 6   } },
  { key: 'nw', dir: { top: true,  left: true   },  cursor: 'nw-resize', style: { top: -3,    left: -3,  width: 12,  height: 12 } },
]

// ── 타입 ──────────────────────────────────────────────────────────
type Phase = 'entering' | 'open' | 'leaving'

interface ResizeDrag {
  startMX: number; startMY: number
  startW: number;  startH: number
  startPX: number; startPY: number
  dir: Required<Dir>
}

const OFFSET_STEP = 28

interface BrowserWindowProps {
  title: string
  url: string
  zIndex: number
  offsetIndex?: number
  maxW?: number
  maxH?: number
  onClose: () => void
  onFocus: () => void
  children?: ReactNode
}

// ── 컴포넌트 ──────────────────────────────────────────────────────
function BrowserWindow({ url, zIndex, offsetIndex = 0, maxW, maxH, onClose, onFocus, children }: BrowserWindowProps) {
  const off = offsetIndex * OFFSET_STEP
  const initW = maxW ? Math.min(DEFAULT_W, maxW) : DEFAULT_W
  const initH = maxH ? Math.min(DEFAULT_H, maxH) : DEFAULT_H
  const [pos,  setPos]  = useState({ x: off, y: off })
  const [size, setSize] = useState({ w: initW, h: initH })
  const [fullscreen, setFullscreen] = useState(false)
  const [dragging,  setDragging]  = useState(false)
  const [resizing,  setResizing]  = useState(false)
  const [phase, setPhase]         = useState<Phase>('entering')

  const dragRef   = useRef<{ px: number; py: number; ox: number; oy: number } | null>(null)
  const resizeRef = useRef<ResizeDrag | null>(null)

  // ── 마운트 직후 페이드 인 ─────────────────────────────────────────
  useEffect(() => {
    const raf = requestAnimationFrame(() => setPhase('open'))
    return () => cancelAnimationFrame(raf)
  }, [])

  function handleClose() {
    if (fullscreen) { onClose(); return }
    setPhase('leaving')
    setTimeout(onClose, 350)
  }

  function handleTransitionEnd(e: TransitionEvent<HTMLDivElement>) {
    // 진입 애니메이션 전용 — 닫힘은 setTimeout으로 처리
  }

  // ── 드래그 ──────────────────────────────────────────────────────
  const onDragDown = useCallback((e: PointerEvent<HTMLDivElement>) => {
    if (fullscreen) return
    e.currentTarget.setPointerCapture(e.pointerId)
    dragRef.current = { px: e.clientX, py: e.clientY, ox: pos.x, oy: pos.y }
    setDragging(true)
  }, [pos, fullscreen])

  const onDragMove = useCallback((e: PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current) return
    if (e.buttons === 0) { onDragUp(); return }
    const dx = e.clientX - dragRef.current.px
    const dy = e.clientY - dragRef.current.py
    const minY = HEADER_HEIGHT - DEFAULT_TOP
    setPos({ x: dragRef.current.ox + dx, y: Math.max(minY, dragRef.current.oy + dy) })
  }, [])

  const onDragUp = useCallback(() => { dragRef.current = null; setDragging(false) }, [])

  // ── 리사이즈 ────────────────────────────────────────────────────
  function onResizeDown(e: PointerEvent<HTMLDivElement>, dir: Dir) {
    e.currentTarget.setPointerCapture(e.pointerId)
    resizeRef.current = {
      startMX: e.clientX, startMY: e.clientY,
      startW: size.w,     startH: size.h,
      startPX: pos.x,     startPY: pos.y,
      dir: { top: !!dir.top, right: !!dir.right, bottom: !!dir.bottom, left: !!dir.left },
    }
    setResizing(true)
  }

  function onResizeMove(e: PointerEvent<HTMLDivElement>) {
    const r = resizeRef.current
    if (!r) return
    if (e.buttons === 0) { onResizeUp(); return }

    const dx = e.clientX - r.startMX
    const dy = e.clientY - r.startMY

    let nW = r.startW, nH = r.startH
    let nX = r.startPX, nY = r.startPY

    const clampW = (w: number) => Math.min(maxW ?? Infinity, Math.max(MIN_W, w))
    const clampH = (h: number) => Math.min(maxH ?? Infinity, Math.max(MIN_H, h))

    // ── 오른쪽 ──
    if (r.dir.right) nW = clampW(r.startW + dx)

    // ── 아래쪽 ──
    if (r.dir.bottom) nH = clampH(r.startH + dy)

    // ── 왼쪽 ──
    if (r.dir.left) {
      nW = clampW(r.startW - dx)
      nX = nW < r.startW ? r.startPX + dx : r.startPX + r.startW - nW
    }

    // ── 위쪽 ──
    if (r.dir.top) {
      const rawAbsTop = DEFAULT_TOP + r.startPY + dy
      if (rawAbsTop < HEADER_HEIGHT) {
        nY = HEADER_HEIGHT - DEFAULT_TOP
        nH = clampH(r.startH + r.startPY - nY)
      } else {
        nH = clampH(r.startH - dy)
        nY = nH > MIN_H ? r.startPY + dy : r.startPY + r.startH - MIN_H
      }
    }

    setSize({ w: nW, h: nH })
    setPos({ x: nX, y: nY })
  }

  function onResizeUp() { resizeRef.current = null; setResizing(false) }

  // ── 스타일 ──────────────────────────────────────────────────────
  const noTransition = dragging || resizing

  const normalStyle: CSSProperties = {
    top: DEFAULT_TOP, left: DEFAULT_LEFT,
    width: size.w,    height: size.h,
    transform: `translate(${pos.x}px, ${pos.y}px)`,
    borderRadius: WIN_RADIUS,
    transition: noTransition ? 'none' : undefined,
  }

  const fullscreenStyle: CSSProperties = {
    top: HEADER_HEIGHT, left: 0,
    width: '100vw', height: `calc(100vh - ${HEADER_HEIGHT}px)`,
    transform: 'translate(0,0)', borderRadius: 0,
  }

  const leavingStyle = phase === 'leaving' ? {
    opacity: 0,
    transform: `translate(${pos.x}px, ${pos.y}px) scale(0.96)`,
    transition: 'opacity 0.18s ease, transform 0.18s ease',
  } : {}

  return (
    <div
      className="browser-window"
      style={{
        ...(fullscreen ? fullscreenStyle : normalStyle),
        opacity: phase === 'open' ? 1 : 0,
        zIndex,
        ...leavingStyle,
      }}
      onPointerDown={e => { e.stopPropagation(); onFocus() }}
      onTransitionEnd={handleTransitionEnd}
    >
      {/* 타이틀바 */}
      <div
        className="browser-window__titlebar"
        onPointerDown={onDragDown}
        onPointerMove={onDragMove}
        onPointerUp={onDragUp}
      >
        <div className="browser-window__controls" onPointerDown={e => e.stopPropagation()}>
          <button className="browser-window__btn browser-window__btn--close"    onClick={handleClose} />
          <button className="browser-window__btn browser-window__btn--minimize" />
          <button className="browser-window__btn browser-window__btn--maximize" onClick={() => setFullscreen(f => !f)} />
        </div>
        <input className="browser-window__url-input" type="text" defaultValue={url} readOnly />
      </div>

      {/* 콘텐츠 */}
      <div className="browser-window__content">{children}</div>

      {/* 리사이즈 핸들 (8방향) */}
      {!fullscreen && HANDLE_DEFS.map(({ key, dir, style, cursor }) => (
        <div
          key={key}
          style={{ position: 'absolute', ...style, cursor, zIndex: 10 }}
          onPointerDown={e => onResizeDown(e, dir)}
          onPointerMove={onResizeMove}
          onPointerUp={onResizeUp}
        />
      ))}
    </div>
  )
}

export default BrowserWindow
