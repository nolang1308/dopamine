import React, { useState, useEffect, useRef } from 'react'
import './BaccaratApp.scss'
import { baccaratEngine, type BaccaratState, type BetZone, type Card } from './baccaratEngine'

interface FlyingChip {
  id: number; sx: number; sy: number; dx: number; dy: number; mx: number; my: number; color: string
}

interface WinCoin {
  id: number; sx: number; sy: number; dx: number; dy: number; mx: number; my: number; delay: number
}

type ModalType = 'deposit' | 'withdraw'

interface BaccaratAppProps {
  assets: number
  accountBalance: number
  onUpdateAssets: (amount: number) => void
  onDeposit: (amount: number) => void
  onWithdraw: (amount: number) => void
}

const CHIP_X2    = -1
const CHIP_ALLIN = -2

const CHIPS = [
  { value: CHIP_ALLIN, label: '올인', color: '#c0392b' },
  { value: 1000,       label: '1K',   color: '#4a90d9' },
  { value: 5000,       label: '5K',   color: '#e74c3c' },
  { value: 10000,      label: '10K',  color: '#27ae60' },
  { value: 50000,      label: '50K',  color: '#8e44ad' },
  { value: 100000,     label: '100K', color: '#e67e22' },
  { value: CHIP_X2,    label: 'X2',   color: '#b8860b' },
]

const TIMER_R      = 40
const TIMER_CIRCUM = 2 * Math.PI * TIMER_R
const BETTING_SECS = 15

function calcScore(cards: Card[]): number {
  return cards.reduce((s, c) => s + c.value, 0) % 10
}

const BaccaratApp: React.FC<BaccaratAppProps> = ({ assets, accountBalance, onDeposit, onWithdraw }) => {
  const [gameState, setGameState] = useState<BaccaratState>(() => baccaratEngine.getState())

  useEffect(() => baccaratEngine.subscribe(() => setGameState(baccaratEngine.getState())), [])

  // 입금/출금 모달
  const [modal, setModal] = useState<ModalType | null>(null)
  const [modalVisible, setModalVisible] = useState(false)
  const [rawAmount, setRawAmount] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (!modal) return
    const raf = requestAnimationFrame(() => setModalVisible(true))
    return () => cancelAnimationFrame(raf)
  }, [modal])
  useEffect(() => { if (modalVisible) inputRef.current?.focus() }, [modalVisible])

  function openModal(type: ModalType) { setRawAmount(''); setModalVisible(false); setModal(type) }
  function closeModal() { setModalVisible(false); setTimeout(() => setModal(null), 260) }

  const isDeposit  = modal === 'deposit'
  const maxAmount  = isDeposit ? assets : accountBalance
  const numAmount  = parseInt(rawAmount.replace(/[^0-9]/g, ''), 10) || 0
  const canConfirm = numAmount > 0 && numAmount <= maxAmount
  const displayAmt = rawAmount ? Number(rawAmount.replace(/[^0-9]/g, '')).toLocaleString() : ''

  function handleModalConfirm() {
    if (!canConfirm) return
    isDeposit ? onDeposit(numAmount) : onWithdraw(numAmount)
    closeModal()
  }

  const [selectedChip, setSelectedChip] = useState(1000)
  const [flyingChips, setFlyingChips]   = useState<FlyingChip[]>([])
  const [winCoins, setWinCoins]         = useState<WinCoin[]>([])

  // 잔액 숫자 애니메이션
  const [displayBalance, setDisplayBalance] = useState(accountBalance)
  const displayBalanceRef = useRef(accountBalance)
  const balanceRafRef     = useRef<number | null>(null)

  useEffect(() => {
    const from = displayBalanceRef.current
    const to   = accountBalance
    if (from === to) return
    if (balanceRafRef.current !== null) cancelAnimationFrame(balanceRafRef.current)
    const start    = performance.now()
    const diff     = to - from
    const duration = Math.min(1500, Math.abs(diff))
    function tick(now: number) {
      const progress = Math.min((now - start) / duration, 1)
      const eased    = 1 - Math.pow(1 - progress, 3)
      const current  = Math.round(from + diff * eased)
      displayBalanceRef.current = current
      setDisplayBalance(current)
      if (progress < 1) balanceRafRef.current = requestAnimationFrame(tick)
    }
    balanceRafRef.current = requestAnimationFrame(tick)
    return () => { if (balanceRafRef.current !== null) cancelAnimationFrame(balanceRafRef.current) }
  }, [accountBalance])

  const containerRef    = useRef<HTMLDivElement>(null)
  const chipButtonRefs  = useRef<Map<number, HTMLButtonElement>>(new Map())
  const zoneButtonRefs  = useRef<Map<string, HTMLButtonElement>>(new Map())
  const balanceRef      = useRef<HTMLDivElement>(null)
  const coinIdRef       = useRef(0)

  useEffect(() => {
    const el = containerRef.current
    if (!el) return
    const REF_W = 680, REF_H = 480
    const ro = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect
      const s = Math.min(Math.max(Math.min(width / REF_W, height / REF_H), 0.5), 1.5)
      el.style.setProperty('--s', s.toFixed(3))
    })
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  // result 페이즈 진입 시 승리 코인 스폰
  const prevPhaseRef = useRef('')
  useEffect(() => {
    if (gameState.phase === 'result' && prevPhaseRef.current !== 'result') {
      const w  = gameState.roundResult
      const cb = gameState.lastBets
      if (w && containerRef.current && balanceRef.current) {
        const totalBet = cb.player + cb.banker + cb.tie
        let pay = 0
        if (w === 'player' && cb.player > 0) pay += cb.player * 2
        if (w === 'banker' && cb.banker > 0) pay += Math.floor(cb.banker * 1.95)
        if (w === 'tie') {
          if (cb.tie > 0) pay += cb.tie * 9
          pay += cb.player + cb.banker
        }
        const net = pay - totalBet
        if (net > 0) {
          const count = Math.min(Math.max(Math.floor(net / 1000), 1), 20)
          const cr = containerRef.current.getBoundingClientRect()
          const br = balanceRef.current.getBoundingClientRect()
          const cx = cr.width / 2
          const cy = cr.height / 2
          const dx = br.left + br.width / 2 - cr.left - cx
          const dy = br.top  + br.height / 2 - cr.top  - cy
          const coins: WinCoin[] = Array.from({ length: count }, (_, i) => {
            const angle = Math.random() * Math.PI * 2
            const r = 50 + Math.random() * 70
            return {
              id: ++coinIdRef.current,
              sx: cx, sy: cy, dx, dy,
              mx: dx / 2 + Math.cos(angle) * r,
              my: dy / 2 + Math.sin(angle) * r,
              delay: i * 40,
            }
          })
          setWinCoins(coins)
          setTimeout(() => setWinCoins([]), count * 40 + 1500)
        }
      }
    }
    prevPhaseRef.current = gameState.phase
  }, [gameState.phase, gameState.roundResult])

  function spawnFlyingChip(zone: BetZone, chipValue: number) {
    if (!containerRef.current) return
    const chipEl = chipButtonRefs.current.get(chipValue)
    const zoneEl = zoneButtonRefs.current.get(zone)
    if (!chipEl || !zoneEl) return

    const cr    = containerRef.current.getBoundingClientRect()
    const chipR = chipEl.getBoundingClientRect()
    const zoneR = zoneEl.getBoundingClientRect()

    const sx = chipR.left + chipR.width  / 2 - cr.left
    const sy = chipR.top  + chipR.height / 2 - cr.top
    const dx = zoneR.left + zoneR.width  / 2 - cr.left - sx
    const dy = zoneR.top  + zoneR.height / 2 - cr.top  - sy
    const len   = Math.sqrt(dx * dx + dy * dy) || 1
    const perpX = -dy / len
    const perpY =  dx / len

    const chip = CHIPS.find(c => c.value === chipValue) ?? CHIPS[0]
    const id   = ++coinIdRef.current
    setFlyingChips(prev => [...prev, {
      id, sx, sy, dx, dy,
      mx: dx / 2 + perpX * 60,
      my: dy / 2 + perpY * 60,
      color: chip.color,
    }])
    setTimeout(() => setFlyingChips(prev => prev.filter(c => c.id !== id)), 700)
  }

  function placeBet(zone: BetZone) {
    if (gameState.phase !== 'betting') return
    const cur = gameState.bets
    const totalCurrentBets = cur.player + cur.banker + cur.tie
    let add: number
    if (selectedChip === CHIP_X2)         add = gameState.lastBets[zone]
    else if (selectedChip === CHIP_ALLIN) add = accountBalance - totalCurrentBets
    else                                  add = selectedChip
    if (add <= 0) return
    const ok = baccaratEngine.placeBet(zone, add)
    if (ok) spawnFlyingChip(zone, selectedChip)
  }

  function clearBets() { baccaratEngine.clearBets() }

  const { phase, timer, timerFading, bets, revealedP, revealedB, roundResult, resultMsg, history } = gameState
  const totalBet    = bets.player + bets.banker + bets.tie
  const timerOffset = TIMER_CIRCUM * (1 - timer / BETTING_SECS)

  return (
    <div className="bacc" ref={containerRef}>

      {/* ── 상단 입금/출금 버튼 ── */}
      <div className="bacc__top-bar">
        <button className="bacc__top-btn bacc__top-btn--deposit"  onClick={() => openModal('deposit')}>입금하기</button>
        <button className="bacc__top-btn bacc__top-btn--withdraw" onClick={() => openModal('withdraw')}>출금하기</button>
      </div>

      {/* ── 카드 테이블 ── */}
      <div className="bacc__table">
        <div className="bacc__side bacc__side--player">
          <div className="bacc__side-label">플레이어</div>
          <div className="bacc__cards">
            {[0, 1, 2].map(i => {
              const c = revealedP[i]
              return c ? (
                <div key={i} className={`bacc__card ${['♥', '♦'].includes(c.suit) ? 'bacc__card--red' : ''}`}>
                  <span className="bacc__card-rank">{c.rank}</span>
                  <span className="bacc__card-suit">{c.suit}</span>
                </div>
              ) : (
                <div key={i} className="bacc__card-slot" />
              )
            })}
          </div>
          <div className="bacc__side-score">
            {revealedP.length > 0 ? calcScore(revealedP) : '–'}
          </div>
        </div>

        <div className="bacc__mid">
          {roundResult && (
            <div className={`bacc__win-tag bacc__win-tag--${roundResult}`}>
              {roundResult === 'player' ? 'P WIN' : roundResult === 'banker' ? 'B WIN' : 'TIE'}
            </div>
          )}
        </div>

        <div className="bacc__side bacc__side--banker">
          <div className="bacc__side-label">뱅커</div>
          <div className="bacc__cards">
            {[0, 1, 2].map(i => {
              const c = revealedB[i]
              return c ? (
                <div key={i} className={`bacc__card ${['♥', '♦'].includes(c.suit) ? 'bacc__card--red' : ''}`}>
                  <span className="bacc__card-rank">{c.rank}</span>
                  <span className="bacc__card-suit">{c.suit}</span>
                </div>
              ) : (
                <div key={i} className="bacc__card-slot" />
              )
            })}
          </div>
          <div className="bacc__side-score">
            {revealedB.length > 0 ? calcScore(revealedB) : '–'}
          </div>
        </div>
      </div>

      {/* ── 원형 타이머 ── */}
      {(phase === 'betting' || timerFading) && (
        <div className={`bacc__timer ${timerFading ? 'bacc__timer--fading' : ''}`}>
          <svg className="bacc__timer-svg" viewBox="0 0 100 100">
            <circle className="bacc__timer-bg" cx="50" cy="50" r={TIMER_R} />
            <circle
              className={`bacc__timer-ring ${timer <= 5 ? 'bacc__timer-ring--urgent' : ''}`}
              cx="50" cy="50" r={TIMER_R}
              style={{ strokeDasharray: TIMER_CIRCUM, strokeDashoffset: timerOffset }}
            />
          </svg>
          <span className={`bacc__timer-num ${timer <= 5 ? 'bacc__timer-num--urgent' : ''}`}>
            {timer}
          </span>
        </div>
      )}

      {/* ── 베팅 정보 ── */}
      <div className="bacc__bet-info">
        {totalBet > 0 ? `총 베팅 ₩${totalBet.toLocaleString()}` : phase === 'betting' ? '베팅 구역을 클릭하세요' : ''}
      </div>

      {/* ── 베팅 존 ── */}
      <div className="bacc__zones">
        {(['player', 'tie', 'banker'] as const).map(zone => (
          <button
            key={zone}
            ref={el => { if (el) zoneButtonRefs.current.set(zone, el) }}
            className={`bacc__zone bacc__zone--${zone} ${roundResult === zone ? 'bacc__zone--winner' : ''}`}
            onClick={() => placeBet(zone)}
            disabled={phase !== 'betting'}
          >
            <span className="bacc__zone-name">
              {zone === 'player' ? '플레이어' : zone === 'banker' ? '뱅커' : '무승부'}
            </span>
            {bets[zone] > 0 ? (
              <span className="bacc__zone-amount">₩{bets[zone].toLocaleString()}</span>
            ) : (
              <span className="bacc__zone-odds">
                {zone === 'player' ? '1 : 1' : zone === 'banker' ? '1 : 0.95' : '1 : 8'}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* ── 칩 버튼 ── */}
      <div className="bacc__chips-wrap">
        <div className="bacc__chips">
          {CHIPS.map(chip => (
            <button
              key={chip.value}
              ref={el => { if (el) chipButtonRefs.current.set(chip.value, el) }}
              className={`bacc__chip ${selectedChip === chip.value ? 'bacc__chip--active' : ''}`}
              style={{ '--chip-color': chip.color } as React.CSSProperties}
              {...(chip.value === CHIP_X2    ? { 'data-x2': ''    } : {})}
              {...(chip.value === CHIP_ALLIN ? { 'data-allin': '' } : {})}
              onClick={() => setSelectedChip(chip.value)}
            >
              {chip.label}
            </button>
          ))}
        </div>
        <div className="bacc__actions">
          <button className="bacc__action-btn" onClick={clearBets} disabled={phase !== 'betting' || totalBet === 0}>
            초기화
          </button>
        </div>
      </div>

      {/* ── 잔액 + 히스토리 (좌측 하단) ── */}
      <div className="bacc__bottom-left">
        <div className="bacc__balance" ref={balanceRef}>
          ₩{displayBalance.toLocaleString()}
        </div>
        <div className="bacc__road">
          {Array.from({ length: 50 }).map((_, i) => {
            const r = history[i]
            return <div key={i} className={`bacc__bead ${r ? `bacc__bead--${r}` : 'bacc__bead--empty'}`} />
          })}
        </div>
      </div>

      {/* ── 결과 오버레이 ── */}
      {phase === 'result' && (
        <div className="bacc__result-overlay">
          <div className={`bacc__result-badge bacc__result-badge--${roundResult}`}>
            {roundResult === 'player' ? 'PLAYER WIN' : roundResult === 'banker' ? 'BANKER WIN' : 'TIE'}
          </div>
          {resultMsg && (
            <div className={`bacc__result-amount ${resultMsg.startsWith('+') || resultMsg === 'PUSH' ? 'bacc__result-amount--pos' : 'bacc__result-amount--neg'}`}>
              {resultMsg}
            </div>
          )}
        </div>
      )}

      {/* ── 입금/출금 모달 ── */}
      {modal && (
        <div
          className={`bacc__modal-overlay${modalVisible ? ' bacc__modal-overlay--visible' : ''}`}
          onClick={e => { if (e.target === e.currentTarget) closeModal() }}
        >
          <div className={`bacc__modal${modalVisible ? ' bacc__modal--visible' : ''}`}>
            <button className="bacc__modal-close" onClick={closeModal}>✕</button>

            <div className="bacc__modal-header">
              <span className="bacc__modal-icon">{isDeposit ? '🪙' : '💵'}</span>
              <h2 className="bacc__modal-title">{isDeposit ? '칩 충전' : '칩 환전'}</h2>
            </div>

            <div className="bacc__modal-balances">
              <div className="bacc__modal-bal">
                <span className="bacc__modal-bal-label">보유 현금</span>
                <span className="bacc__modal-bal-value">₩{assets.toLocaleString()}</span>
              </div>
              <span className="bacc__modal-bal-arrow">{isDeposit ? '→' : '←'}</span>
              <div className="bacc__modal-bal bacc__modal-bal--right">
                <span className="bacc__modal-bal-label">카지노 칩</span>
                <span className="bacc__modal-bal-value">₩{accountBalance.toLocaleString()}</span>
              </div>
            </div>

            <div className="bacc__modal-input-wrap">
              <span className="bacc__modal-currency">₩</span>
              <input
                ref={inputRef}
                className="bacc__modal-input"
                type="text" inputMode="numeric" placeholder="0"
                value={displayAmt}
                onChange={e => setRawAmount(e.target.value.replace(/[^0-9]/g, ''))}
                onKeyDown={e => e.key === 'Enter' && handleModalConfirm()}
              />
              {numAmount > 0 && (
                <button className="bacc__modal-clear" onClick={() => setRawAmount('')}>✕</button>
              )}
            </div>

            {numAmount > maxAmount && numAmount > 0 && (
              <p className="bacc__modal-error">
                {isDeposit ? '보유 현금이 부족합니다' : '카지노 칩이 부족합니다'}
              </p>
            )}

            <div className="bacc__modal-presets">
              {[10000, 50000, 100000, 500000, 1000000].map(amt => (
                <button
                  key={amt}
                  className="bacc__modal-preset"
                  onClick={() => setRawAmount(String(Math.min(amt, maxAmount)))}
                >
                  {amt >= 1000000 ? `${amt / 1000000}백만` : `${amt / 10000}만`}
                </button>
              ))}
              <button
                className="bacc__modal-preset bacc__modal-preset--all"
                onClick={() => setRawAmount(String(Math.floor(maxAmount)))}
              >
                전액
              </button>
            </div>

            <button
              className={`bacc__confirm-btn bacc__confirm-btn--${isDeposit ? 'deposit' : 'withdraw'}${!canConfirm ? ' bacc__confirm-btn--disabled' : ''}`}
              onClick={handleModalConfirm} disabled={!canConfirm}
            >
              {isDeposit ? '충전하기' : '환전하기'}
            </button>
          </div>
        </div>
      )}

      {/* ── 날아가는 칩 ── */}
      {flyingChips.map(fc => (
        <div
          key={fc.id}
          className="bacc__flying-chip"
          style={{
            left: fc.sx,
            top:  fc.sy,
            '--color': fc.color,
            '--dx': `${fc.dx}px`,
            '--dy': `${fc.dy}px`,
            '--mx': `${fc.mx}px`,
            '--my': `${fc.my}px`,
          } as React.CSSProperties}
        />
      ))}

      {/* ── 승리 코인 ── */}
      {winCoins.map(wc => (
        <div
          key={wc.id}
          className="bacc__win-coin"
          style={{
            left: wc.sx,
            top:  wc.sy,
            '--dx': `${wc.dx}px`,
            '--dy': `${wc.dy}px`,
            '--mx': `${wc.mx}px`,
            '--my': `${wc.my}px`,
            animationDelay: `${wc.delay}ms`,
          } as React.CSSProperties}
        />
      ))}
    </div>
  )
}

export default BaccaratApp
