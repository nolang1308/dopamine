import { useRef, useEffect } from 'react'

// ── 상수 ────────────────────────────────────────────────────────
const STRIPS      = 64   // 분할 수 — 많을수록 부드러운 곡선
const TITLEBAR_H  = 44
const BTN_RADIUS  = 6.5
const WIN_RADIUS  = 12

// ── 유틸 ────────────────────────────────────────────────────────
function lerp(a: number, b: number, t: number) { return a + (b - a) * t }

/** ease-out cubic */
function easeOut(t: number) { return 1 - (1 - t) ** 3 }
/** ease-in cubic */
function easeIn(t: number)  { return t ** 3 }

/** rounded-rect path (ctx.roundRect 대신 — 구형 Safari 호환) */
function rRect(
  ctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D,
  x: number, y: number, w: number, h: number,
  tl = 0, tr = tl, br = tl, bl = tl,
) {
  ctx.beginPath()
  ctx.moveTo(x + tl, y)
  ctx.lineTo(x + w - tr, y); ctx.arcTo(x + w, y,     x + w, y + tr,     tr)
  ctx.lineTo(x + w, y + h - br); ctx.arcTo(x + w, y + h, x + w - br, y + h, br)
  ctx.lineTo(x + bl, y + h);  ctx.arcTo(x,     y + h, x,     y + h - bl, bl)
  ctx.lineTo(x, y + tl);      ctx.arcTo(x,     y,     x + tl, y,         tl)
  ctx.closePath()
}

// ── 창 모형 렌더 ─────────────────────────────────────────────────
// 실제 DOM 캡처 대신, 동일한 색상/구조로 canvas에 직접 그린다.
function drawWindowMockup(
  ctx: OffscreenCanvasRenderingContext2D,
  w: number, h: number,
) {
  // 타이틀바
  ctx.fillStyle = '#2b2b3a'
  rRect(ctx, 0, 0, w, TITLEBAR_H, WIN_RADIUS, WIN_RADIUS, 0, 0)
  ctx.fill()

  // 신호등 버튼
  ;[
    { x: 16, color: '#FF5F57' },
    { x: 37, color: '#FFBD2E' },
    { x: 58, color: '#28CA41' },
  ].forEach(({ x, color }) => {
    ctx.fillStyle = color
    ctx.beginPath()
    ctx.arc(x, TITLEBAR_H / 2, BTN_RADIUS, 0, Math.PI * 2)
    ctx.fill()
  })

  // URL 입력창 배경
  ctx.fillStyle = '#14141f'
  rRect(ctx, 82, 9, w - 98, 26, 5)
  ctx.fill()
  ctx.strokeStyle = 'rgba(255,255,255,0.12)'
  ctx.lineWidth = 1
  rRect(ctx, 82, 9, w - 98, 26, 5)
  ctx.stroke()

  // 콘텐츠 영역
  ctx.fillStyle = '#16161f'
  rRect(ctx, 0, TITLEBAR_H, w, h - TITLEBAR_H, 0, 0, WIN_RADIUS, WIN_RADIUS)
  ctx.fill()

  // 외곽 테두리
  ctx.strokeStyle = 'rgba(255,255,255,0.08)'
  ctx.lineWidth = 1
  rRect(ctx, 0.5, 0.5, w - 1, h - 1, WIN_RADIUS)
  ctx.stroke()
}

// ── 메시 변형 프레임 렌더 ────────────────────────────────────────
// t = 0 → 아이콘 한 점 / t = 1 → 전체 창
function drawGenieFrame(
  ctx: CanvasRenderingContext2D,
  src: OffscreenCanvas,
  t: number,
  iconCX: number,   // 아이콘 중심 X (canvas 기준, 음수 가능)
  W: number, H: number,
) {
  ctx.clearRect(0, 0, W, H)

  const stripH = H / STRIPS

  for (let i = 0; i < STRIPS; i++) {
    const v = i / (STRIPS - 1)          // 0 = 위, 1 = 아래

    // 각 스트립의 로컬 진행도 — 위쪽이 먼저 열린다
    const rawLt = t / (0.38 + 0.62 * v)
    const lt = Math.min(1, Math.max(0, rawLt))

    if (lt < 0.001) continue

    // 소스 (원본 이미지에서 잘라낼 부분)
    const srcY = Math.floor(i * stripH)
    const srcH = Math.ceil(stripH) + 1   // +1 → 스트립 사이 틈 방지

    // 목적지 X (아이콘 CX → 창 전체 너비로 열림)
    const dLeft  = lerp(iconCX, 0, lt)
    const dRight = lerp(iconCX, W, lt)
    const dW = dRight - dLeft

    if (dW < 0.5) continue

    const dY = Math.floor(i * stripH)
    const dH = Math.ceil(stripH) + 1

    ctx.drawImage(src, 0, srcY, W, srcH, dLeft, dY, dW, dH)
  }
}

// ── 컴포넌트 ─────────────────────────────────────────────────────
interface GenieCanvasProps {
  direction: 'in' | 'out'
  x: number          // 캔버스 화면 위치 (fixed)
  y: number
  w: number
  h: number
  iconCX: number     // 아이콘 중심 X (canvas 기준, 음수 가능)
  zIndex: number
  onComplete: () => void
}

function GenieCanvas({ direction, x, y, w, h, iconCX, zIndex, onComplete }: GenieCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const ctx = canvas.getContext('2d')!

    // 창 모형을 OffscreenCanvas에 미리 그려둔다
    const src = new OffscreenCanvas(w, h)
    drawWindowMockup(src.getContext('2d')!, w, h)

    const DURATION = direction === 'in' ? 500 : 420
    const start = performance.now()
    let rafId: number

    function animate(now: number) {
      const elapsed = now - start
      const rawT = Math.min(elapsed / DURATION, 1)

      // 전체 이징: 열 때 ease-out, 닫을 때 ease-in
      const globalT = direction === 'in'
        ? easeOut(rawT)
        : 1 - easeIn(rawT)

      drawGenieFrame(ctx, src, globalT, iconCX, w, h)

      if (elapsed < DURATION) {
        rafId = requestAnimationFrame(animate)
      } else {
        // 마지막 프레임 확정 렌더
        drawGenieFrame(ctx, src, direction === 'in' ? 1 : 0, iconCX, w, h)
        onComplete()
      }
    }

    rafId = requestAnimationFrame(animate)
    return () => cancelAnimationFrame(rafId)
  // onComplete는 안정적 참조라고 가정 (useCallback 권장)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <canvas
      ref={canvasRef}
      width={w}
      height={h}
      style={{
        position: 'fixed',
        top: y,
        left: x,
        zIndex,
        pointerEvents: 'none',
      }}
    />
  )
}

export default GenieCanvas
