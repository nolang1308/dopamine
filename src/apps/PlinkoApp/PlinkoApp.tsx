import { useState, useRef, useEffect, type CSSProperties } from 'react'
import './PlinkoApp.scss'

export interface PlinkoResult {
  slot: number
  multiplier: number
  betAmount: number
  net: number
}

interface Props {
  assets: number
  balance: number
  onDeposit:  (amount: number) => void
  onWithdraw: (amount: number) => void
  onResult:   (result: PlinkoResult) => void
}

// ── Board constants ───────────────────────────────────────
const ROWS        = 12
const SLOTS       = ROWS + 1   // 13
const CW          = 480
const CH          = 480
const PIN_R       = 5
const BALL_R      = 8
const COL_SP      = 36         // horizontal spacing
const ROW_SP      = 30         // vertical spacing
const FIRST_ROW_Y = 48
const LEFT_WALL   = 6
const RIGHT_WALL  = 474
// Slot zone starts just below the last row of pins
const SLOT_TOP    = FIRST_ROW_Y + (ROWS - 1) * ROW_SP + PIN_R + BALL_R + 18
const SLOT_H      = CH - SLOT_TOP - 6

// Row i (0 = top) has i+1 pins, cols 0..i
// Row 0: 1 pin at center  |  Row 11: 12 pins
function pinX(row: number, col: number) {
  return CW / 2 + (col - row / 2) * COL_SP
}
function pinY(row: number) {
  return FIRST_ROW_Y + row * ROW_SP
}

// Build pin list once (outside component → stable reference)
const PINS: { x: number; y: number }[] = []
for (let r = 1; r < ROWS; r++)
  for (let c = 0; c <= r; c++)
    PINS.push({ x: pinX(r, c), y: pinY(r) })

// Slot center x
function slotCX(s: number) { return LEFT_WALL + (s + 0.5) * COL_SP }

// Multipliers (symmetric, 13 values)
const MULTS = [50, 15, 5, 2, 1, 0.5, 0.3, 0.5, 1, 2, 5, 15, 50]

function multColor(m: number): string {
  if (m >= 15) return '#e74c3c'
  if (m >= 5)  return '#e67e22'
  if (m >= 2)  return '#f1c40f'
  if (m >= 1)  return '#2ecc71'
  return '#3d89d4'
}

// ── Drawing ───────────────────────────────────────────────
function drawScene(
  ctx: CanvasRenderingContext2D,
  ball: { x: number; y: number } | null,
  activeSlot: number | null,
) {
  ctx.clearRect(0, 0, CW, CH)

  // Background gradient
  const bg = ctx.createLinearGradient(0, 0, 0, CH)
  bg.addColorStop(0, '#0a1628')
  bg.addColorStop(1, '#07101e')
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, CW, CH)

  // Side walls (subtle)
  ctx.strokeStyle = 'rgba(255,255,255,0.08)'
  ctx.lineWidth = 1
  ctx.beginPath()
  ctx.moveTo(LEFT_WALL, FIRST_ROW_Y - 20)
  ctx.lineTo(LEFT_WALL, SLOT_TOP + SLOT_H)
  ctx.moveTo(RIGHT_WALL, FIRST_ROW_Y - 20)
  ctx.lineTo(RIGHT_WALL, SLOT_TOP + SLOT_H)
  ctx.stroke()

  // Pins
  ctx.shadowColor = 'rgba(212,175,55,0.55)'
  ctx.shadowBlur  = 7
  ctx.fillStyle   = '#d4af37'
  for (const p of PINS) {
    ctx.beginPath()
    ctx.arc(p.x, p.y, PIN_R, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.shadowBlur = 0

  // Slots
  for (let s = 0; s < SLOTS; s++) {
    const sx    = LEFT_WALL + s * COL_SP
    const color = multColor(MULTS[s])
    const isWin = activeSlot === s

    ctx.beginPath()
    roundRect(ctx, sx + 1.5, SLOT_TOP, COL_SP - 3, SLOT_H, 4)
    ctx.fillStyle = isWin ? color : color + '55'
    ctx.fill()

    if (isWin) {
      ctx.shadowColor = color
      ctx.shadowBlur  = 12
      ctx.strokeStyle = '#fff'
      ctx.lineWidth   = 1.5
      ctx.stroke()
      ctx.shadowBlur = 0
    }

    // Label
    const label  = MULTS[s] >= 1 ? `${MULTS[s]}x` : `${MULTS[s]}x`
    const fSize  = MULTS[s] >= 10 ? 8.5 : 10
    ctx.font         = `bold ${fSize}px sans-serif`
    ctx.textAlign    = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillStyle    = isWin ? '#fff' : 'rgba(255,255,255,0.82)'
    ctx.fillText(label, sx + COL_SP / 2, SLOT_TOP + SLOT_H / 2)
  }

  // Ball
  if (ball) {
    const grad = ctx.createRadialGradient(
      ball.x - 2.5, ball.y - 3, 1,
      ball.x, ball.y, BALL_R,
    )
    grad.addColorStop(0, '#ffffff')
    grad.addColorStop(0.4, '#e0e0e0')
    grad.addColorStop(1, '#888888')

    ctx.shadowColor = 'rgba(255,255,255,0.85)'
    ctx.shadowBlur  = 14
    ctx.beginPath()
    ctx.arc(ball.x, ball.y, BALL_R, 0, Math.PI * 2)
    ctx.fillStyle = grad
    ctx.fill()
    ctx.shadowBlur = 0
  }
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number, y: number, w: number, h: number, r: number,
) {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.arcTo(x + w, y,     x + w, y + h, r)
  ctx.arcTo(x + w, y + h, x,     y + h, r)
  ctx.arcTo(x,     y + h, x,     y,     r)
  ctx.arcTo(x,     y,     x + w, y,     r)
  ctx.closePath()
}

// ── Physics ───────────────────────────────────────────────
const GRAVITY    = 900   // px / s²
const MAX_SPEED  = 750
const RESTITUTION = 0.48

interface BallState { x: number; y: number; vx: number; vy: number }

function physicsStep(ball: BallState, dt: number): number | null {
  ball.vy += GRAVITY * dt

  // speed cap
  const spd = Math.hypot(ball.vx, ball.vy)
  if (spd > MAX_SPEED) {
    ball.vx *= MAX_SPEED / spd
    ball.vy *= MAX_SPEED / spd
  }

  ball.x += ball.vx * dt
  ball.y += ball.vy * dt

  // Walls
  if (ball.x - BALL_R < LEFT_WALL) {
    ball.x  = LEFT_WALL + BALL_R
    ball.vx = Math.abs(ball.vx) * 0.5
  }
  if (ball.x + BALL_R > RIGHT_WALL) {
    ball.x  = RIGHT_WALL - BALL_R
    ball.vx = -Math.abs(ball.vx) * 0.5
  }

  // Pin collisions
  for (const p of PINS) {
    const dx   = ball.x - p.x
    const dy   = ball.y - p.y
    const dist = Math.hypot(dx, dy)
    const min  = BALL_R + PIN_R
    if (dist < min && dist > 0.001) {
      const nx  = dx / dist
      const ny  = dy / dist
      // Separate
      ball.x += nx * (min - dist) * 1.01
      ball.y += ny * (min - dist) * 1.01
      // Reflect
      const dot = ball.vx * nx + ball.vy * ny
      if (dot < 0) {
        ball.vx -= (1 + RESTITUTION) * dot * nx
        ball.vy -= (1 + RESTITUTION) * dot * ny
        // Small random horizontal kick for natural spread
        ball.vx += (Math.random() - 0.5) * 55
      }
    }
  }

  // Landed?
  if (ball.y + BALL_R > SLOT_TOP) {
    return Math.max(0, Math.min(SLOTS - 1, Math.floor((ball.x - LEFT_WALL) / COL_SP)))
  }
  return null
}

// ── Chips ─────────────────────────────────────────────────
const CHIP_X2    = -1
const CHIP_ALLIN = -2
const CHIPS = [
  { value: CHIP_ALLIN, label: '올인', color: '#c0392b' },
  { value: 1_000,      label: '1K',   color: '#4a90d9' },
  { value: 5_000,      label: '5K',   color: '#e74c3c' },
  { value: 10_000,     label: '10K',  color: '#27ae60' },
  { value: 50_000,     label: '50K',  color: '#8e44ad' },
  { value: 100_000,    label: '100K', color: '#e67e22' },
  { value: CHIP_X2,    label: 'X2',   color: '#b8860b' },
]

type ModalType = 'deposit' | 'withdraw'

// ── Component ─────────────────────────────────────────────
export default function PlinkoApp({ assets, balance, onDeposit, onWithdraw, onResult }: Props) {
  const [betAmount,     setBetAmount]     = useState(1_000)
  const [dropping,      setDropping]      = useState(false)
  const [lastResult,    setLastResult]    = useState<PlinkoResult | null>(null)
  const [winSlot,       setWinSlot]       = useState<number | null>(null)
  const [modal,         setModal]         = useState<ModalType | null>(null)
  const [modalVisible,  setModalVisible]  = useState(false)
  const [rawAmount,     setRawAmount]     = useState('')

  const canvasRef    = useRef<HTMLCanvasElement>(null)
  const rafRef       = useRef<number | null>(null)
  const ballRef      = useRef<BallState | null>(null)
  const winSlotRef   = useRef<number | null>(null)
  const prevTimeRef  = useRef<number | null>(null)

  // Draw static board on mount and when winSlot changes (not while dropping)
  useEffect(() => {
    if (dropping) return
    const canvas = canvasRef.current
    if (!canvas) return
    drawScene(canvas.getContext('2d')!, null, winSlot)
  }, [winSlot, dropping])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    drawScene(canvas.getContext('2d')!, null, null)
  }, [])

  // Cleanup RAF on unmount
  useEffect(() => () => { if (rafRef.current) cancelAnimationFrame(rafRef.current) }, [])

  function drop() {
    if (dropping || balance < betAmount || betAmount <= 0) return

    setDropping(true)
    setLastResult(null)
    setWinSlot(null)
    winSlotRef.current = null
    prevTimeRef.current = null

    // Ball starts at top center with tiny random seed
    ballRef.current = {
      x:  CW / 2 + (Math.random() - 0.5) * 3,
      y:  FIRST_ROW_Y - BALL_R - 4,
      vx: (Math.random() - 0.5) * 15,
      vy: 60,
    }

    const ctx = canvasRef.current!.getContext('2d')!
    const SUBSTEPS = 4

    function animate(now: number) {
      if (prevTimeRef.current === null) prevTimeRef.current = now
      const dt      = Math.min((now - prevTimeRef.current) / 1000, 0.05)
      prevTimeRef.current = now

      let landed: number | null = null
      const subDt = dt / SUBSTEPS
      for (let i = 0; i < SUBSTEPS && landed === null; i++) {
        landed = physicsStep(ballRef.current!, subDt)
      }

      if (landed !== null) {
        ballRef.current   = null
        winSlotRef.current = landed

        const mult   = MULTS[landed]
        const net    = Math.round(betAmount * mult) - betAmount
        const result: PlinkoResult = { slot: landed, multiplier: mult, betAmount, net }

        drawScene(ctx, null, landed)
        setWinSlot(landed)
        setLastResult(result)
        setDropping(false)
        onResult(result)

        setTimeout(() => {
          winSlotRef.current = null
          setWinSlot(null)
        }, 2500)
        return
      }

      drawScene(ctx, ballRef.current, null)
      rafRef.current = requestAnimationFrame(animate)
    }

    rafRef.current = requestAnimationFrame(animate)
  }

  // Modal helpers
  const isDeposit  = modal === 'deposit'
  const maxAmount  = isDeposit ? assets : balance
  const numAmount  = parseInt(rawAmount.replace(/[^0-9]/g, ''), 10) || 0
  const canConfirm = numAmount > 0 && numAmount <= maxAmount
  const displayAmt = rawAmount ? Number(rawAmount.replace(/[^0-9]/g, '')).toLocaleString() : ''

  function openModal(type: ModalType) {
    setRawAmount(''); setModal(type)
    requestAnimationFrame(() => setModalVisible(true))
  }
  function closeModal() {
    setModalVisible(false)
    setTimeout(() => setModal(null), 260)
  }
  function handleModalConfirm() {
    if (!canConfirm) return
    isDeposit ? onDeposit(numAmount) : onWithdraw(numAmount)
    closeModal()
  }

  const canDrop = !dropping && balance >= betAmount && betAmount > 0

  return (
    <div className="plinko-app">

      {/* ── 헤더 ── */}
      <div className="plinko-app__header">
        <div className="plinko-app__balance-wrap">
          <span className="plinko-app__balance-label">잔액</span>
          <span className="plinko-app__balance-value">₩{balance.toLocaleString()}</span>
        </div>
        <div className="plinko-app__header-btns">
          <button className="plinko-app__hbtn" onClick={() => openModal('deposit')}>입금하기</button>
          <button className="plinko-app__hbtn" onClick={() => openModal('withdraw')}>출금하기</button>
        </div>
      </div>

      {/* ── 보드 ── */}
      <div className="plinko-app__board-wrap">
        <canvas ref={canvasRef} width={CW} height={CH} className="plinko-app__canvas" />
      </div>

      {/* ── 결과 표시 ── */}
      <div className="plinko-app__result-row">
        {lastResult && !dropping ? (
          <div className={`plinko-app__result${lastResult.net >= 0 ? ' plinko-app__result--win' : ' plinko-app__result--lose'}`}>
            <span className="plinko-app__result-mult" style={{ color: multColor(lastResult.multiplier) }}>
              {lastResult.multiplier}x
            </span>
            <span className="plinko-app__result-net">
              {lastResult.net >= 0 ? '+' : ''}₩{lastResult.net.toLocaleString()}
            </span>
          </div>
        ) : (
          <div className="plinko-app__result-placeholder" />
        )}
      </div>

      {/* ── 칩 + 드롭 버튼 ── */}
      <div className="plinko-app__controls">
        <div className="plinko-app__chips">
          {CHIPS.map(chip => (
            <button
              key={chip.value}
              className={`plinko-app__chip${chip.value > 0 && betAmount === chip.value ? ' plinko-app__chip--active' : ''}`}
              style={{ '--chip-color': chip.color } as CSSProperties}
              {...(chip.value === CHIP_X2    ? { 'data-x2': ''    } : {})}
              {...(chip.value === CHIP_ALLIN ? { 'data-allin': '' } : {})}
              onClick={() => {
                if      (chip.value === CHIP_X2)    setBetAmount(prev => Math.min(prev * 2, balance > 0 ? balance : prev * 2))
                else if (chip.value === CHIP_ALLIN) setBetAmount(balance > 0 ? balance : betAmount)
                else                                 setBetAmount(chip.value)
              }}
              disabled={dropping}
            >
              {chip.label}
            </button>
          ))}
        </div>

        <button
          className={`plinko-app__drop-btn${canDrop ? '' : ' plinko-app__drop-btn--disabled'}`}
          onClick={drop}
          disabled={!canDrop}
        >
          {dropping ? '공 낙하 중...' : `₩${betAmount.toLocaleString()} 베팅`}
        </button>
      </div>

      {/* ── 입금/출금 모달 ── */}
      {modal && (
        <div
          className={`plinko-app__modal${modalVisible ? ' plinko-app__modal--visible' : ''}`}
          onClick={e => { if (e.target === e.currentTarget) closeModal() }}
        >
          <div className="plinko-app__modal-box">
            <button className="plinko-app__modal-close" onClick={closeModal}>✕</button>
            <div className="plinko-app__modal-title">{isDeposit ? '입금' : '출금'}</div>

            <div className="plinko-app__modal-balances">
              <div className="plinko-app__modal-bal">
                <span className="plinko-app__modal-bal-label">보유 현금</span>
                <span className="plinko-app__modal-bal-value">₩{assets.toLocaleString()}</span>
              </div>
              <span className="plinko-app__modal-arrow">{isDeposit ? '→' : '←'}</span>
              <div className="plinko-app__modal-bal plinko-app__modal-bal--right">
                <span className="plinko-app__modal-bal-label">잔액</span>
                <span className="plinko-app__modal-bal-value">₩{balance.toLocaleString()}</span>
              </div>
            </div>

            <div className="plinko-app__modal-input-wrap">
              <span className="plinko-app__modal-currency">₩</span>
              <input
                className="plinko-app__modal-input"
                type="text" inputMode="numeric" placeholder="0"
                value={displayAmt}
                onChange={e => setRawAmount(e.target.value.replace(/[^0-9]/g, ''))}
                onKeyDown={e => e.key === 'Enter' && handleModalConfirm()}
                autoFocus
              />
              {numAmount > 0 && (
                <button className="plinko-app__modal-x" onClick={() => setRawAmount('')}>✕</button>
              )}
            </div>

            {numAmount > maxAmount && numAmount > 0 && (
              <p className="plinko-app__modal-error">
                {isDeposit ? '보유 현금이 부족합니다' : '잔액이 부족합니다'}
              </p>
            )}

            <div className="plinko-app__modal-presets">
              {[10_000, 50_000, 100_000, 500_000, 1_000_000].map(amt => (
                <button
                  key={amt}
                  className="plinko-app__modal-preset"
                  onClick={() => setRawAmount(String(Math.min(amt, maxAmount)))}
                >
                  {amt >= 1_000_000 ? `${amt / 1_000_000}백만` : `${amt / 10_000}만`}
                </button>
              ))}
              <button
                className="plinko-app__modal-preset plinko-app__modal-preset--all"
                onClick={() => setRawAmount(String(Math.floor(maxAmount)))}
              >전액</button>
            </div>

            <button
              className={`plinko-app__modal-confirm${!canConfirm ? ' plinko-app__modal-confirm--disabled' : ''}`}
              onClick={handleModalConfirm}
              disabled={!canConfirm}
            >
              {isDeposit ? '충전하기' : '환전하기'}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
