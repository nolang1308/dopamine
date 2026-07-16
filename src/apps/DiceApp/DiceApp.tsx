import { useState, useRef, useEffect, type CSSProperties } from 'react'
import './DiceApp.scss'

export interface DiceResult {
  die1: number
  die2: number
  sum: number
  betType: string
  betAmount: number
  net: number
}

interface Props {
  assets: number
  balance: number
  onDeposit:  (amount: number) => void
  onWithdraw: (amount: number) => void
  onResult:   (result: DiceResult) => void
}

type BetZone = number  // 2–12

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

const DOT_CELLS: Record<number, [number, number][]> = {
  1: [[1,1]],
  2: [[0,2],[2,0]],
  3: [[0,2],[1,1],[2,0]],
  4: [[0,0],[0,2],[2,0],[2,2]],
  5: [[0,0],[0,2],[1,1],[2,0],[2,2]],
  6: [[0,0],[0,2],[1,0],[1,2],[2,0],[2,2]],
}

function Die({ value, rolling }: { value: number; rolling: boolean }) {
  const dots = DOT_CELLS[value] ?? []
  return (
    <div className={`dd-die${rolling ? ' dd-die--rolling' : ''}`}>
      <div className="dd-die__grid">
        {Array.from({ length: 9 }, (_, i) => {
          const row = Math.floor(i / 3)
          const col = i % 3
          const hasDot = dots.some(([r, c]) => r === row && c === col)
          return <div key={i} className={`dd-die__cell${hasDot ? ' dd-die__cell--dot' : ''}`} />
        })}
      </div>
    </div>
  )
}

type ModalType = 'deposit' | 'withdraw'

interface OverlayData { net: number; sum: number }

export default function DiceApp({ assets, balance, onDeposit, onWithdraw, onResult }: Props) {
  const [bets, setBets]               = useState<Partial<Record<string, number>>>({})
  const [selectedChip, setSelectedChip] = useState(1_000)
  const [dice, setDice]               = useState<[number, number]>([1, 1])
  const [rolling, setRolling]         = useState(false)
  const [lastResult, setLastResult]   = useState<{ net: number; sum: number } | null>(null)
  const [overlay, setOverlay]         = useState<OverlayData | null>(null)
  const [overlayVisible, setOverlayVisible] = useState(false)
  const [modal, setModal]             = useState<ModalType | null>(null)
  const [modalVisible, setModalVisible] = useState(false)
  const [rawAmount, setRawAmount]     = useState('')

  const rollRef        = useRef<ReturnType<typeof setInterval> | null>(null)
  const overlayTimers  = useRef<ReturnType<typeof setTimeout>[]>([])
  const canRollRef     = useRef(false)
  const rollFnRef      = useRef<() => void>(() => {})

  function clearOverlayTimers() {
    overlayTimers.current.forEach(clearTimeout)
    overlayTimers.current = []
  }

  useEffect(() => () => { clearOverlayTimers() }, [])

  // 스페이스바로 굴리기
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.code !== 'Space') return
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return
      e.preventDefault()
      if (canRollRef.current) rollFnRef.current()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  const totalBet = Object.values(bets).reduce((s, v) => s + (v ?? 0), 0)

  function placeBet(zone: BetZone) {
    if (rolling) return
    const key = String(zone)
    const cur = bets[key] ?? 0
    let add: number
    if (selectedChip === CHIP_X2)         add = cur
    else if (selectedChip === CHIP_ALLIN) add = balance - totalBet
    else                                  add = selectedChip
    if (add <= 0 || totalBet + add > balance) return
    setBets(prev => ({ ...prev, [key]: (prev[key] ?? 0) + add }))
  }

  function clearBets() { if (!rolling) setBets({}) }

  function openModal(type: ModalType) {
    setRawAmount(''); setModal(type)
    requestAnimationFrame(() => setModalVisible(true))
  }
  function closeModal() {
    setModalVisible(false)
    setTimeout(() => setModal(null), 260)
  }

  const isDeposit  = modal === 'deposit'
  const maxAmount  = isDeposit ? assets : balance
  const numAmount  = parseInt(rawAmount.replace(/[^0-9]/g, ''), 10) || 0
  const canConfirm = numAmount > 0 && numAmount <= maxAmount
  const displayAmt = rawAmount ? Number(rawAmount.replace(/[^0-9]/g, '')).toLocaleString() : ''

  function handleModalConfirm() {
    if (!canConfirm) return
    isDeposit ? onDeposit(numAmount) : onWithdraw(numAmount)
    closeModal()
  }

  function roll() {
    if (totalBet <= 0 || rolling) return

    clearOverlayTimers()
    setOverlay(null)
    setOverlayVisible(false)

    const snapshot      = { ...bets }
    const snapshotTotal = totalBet
    setRolling(true)
    setLastResult(null)

    let ticks = 0
    rollRef.current = setInterval(() => {
      setDice([Math.ceil(Math.random() * 6), Math.ceil(Math.random() * 6)])
      if (++ticks >= 18) {
        clearInterval(rollRef.current!)
        const d1  = Math.ceil(Math.random() * 6)
        const d2  = Math.ceil(Math.random() * 6)
        const sum = d1 + d2
        setDice([d1, d2])

        let net = 0
        const entries = Object.entries(snapshot)
        for (const [key, amt] of entries) {
          if (!amt) continue
          net += parseInt(key) === sum ? amt * 10 : -amt
        }

        const betTypeLabel = entries
          .filter(([, v]) => v && v > 0)
          .map(([k]) => k)
          .join(', ')

        setLastResult({ net, sum })
        setBets({})
        onResult({ die1: d1, die2: d2, sum, betType: betTypeLabel, betAmount: snapshotTotal, net })
        setRolling(false)

        // 1초 뒤에 결과 오버레이 표시
        const t1 = setTimeout(() => {
          setOverlay({ net, sum })
          requestAnimationFrame(() => setOverlayVisible(true))
          const t2 = setTimeout(() => {
            setOverlayVisible(false)
            const t3 = setTimeout(() => setOverlay(null), 400)
            overlayTimers.current.push(t3)
          }, 2000)
          overlayTimers.current.push(t2)
        }, 1000)
        overlayTimers.current.push(t1)
      }
    }, 60)
  }

  const canRoll = totalBet > 0 && !rolling
  canRollRef.current = canRoll
  rollFnRef.current  = roll
  const liveSum = dice[0] + dice[1]

  return (
    <div className="dice-app">

      {/* ── 헤더 ── */}
      <div className="dice-app__header">
        <div className="dice-app__balance-wrap">
          <span className="dice-app__balance-label">잔액</span>
          <span className="dice-app__balance-value">₩{balance.toLocaleString()}</span>
        </div>
        <div className="dice-app__header-btns">
          <button className="dice-app__hbtn" onClick={() => openModal('deposit')}>입금하기</button>
          <button className="dice-app__hbtn" onClick={() => openModal('withdraw')}>출금하기</button>
        </div>
      </div>

      {/* ── 주사위 + 합계 ── */}
      <div className="dice-app__dice-area">
        <Die value={dice[0]} rolling={rolling} />

        {/* 합계 표시 — 굴리는 중이거나 결과 있을 때만 */}
        <div className="dice-app__sum-display">
          {(rolling || lastResult !== null) && (
            <>
              <span className={`dice-app__sum-number${lastResult && !rolling ? ' dice-app__sum-number--final' : ''}`}>
                {liveSum}
              </span>
              {/*<span className="dice-app__sum-label">합계</span>*/}
            </>
          )}
        </div>

        <Die value={dice[1]} rolling={rolling} />
      </div>

      {/* ── 숫자 베팅 (2–12) 정사각형 버튼 ── */}
      <div className="dice-app__num-grid">
        {([2,3,4,5,6,7,8,9,10,11,12] as number[]).map(n => {
          const betOn = bets[String(n)] ?? 0
          return (
            <button
              key={n}
              className={`dice-app__num-btn${betOn > 0 ? ' dice-app__num-btn--active' : ''}`}
              onClick={() => placeBet(n)}
              disabled={rolling}
            >
              <span className="dice-app__num-val">{n}</span>
              {betOn > 0 && (
                <span className="dice-app__num-bet">₩{betOn.toLocaleString()}</span>
              )}
            </button>
          )
        })}
      </div>



      {/* ── 하단 ── */}
      <div className="dice-app__footer">
        <div className="dice-app__bet-info">
          {totalBet > 0 ? `총 베팅 ₩${totalBet.toLocaleString()}` : (rolling ? '' : '베팅 구역을 클릭하세요')}
        </div>
        {/* ── 칩 선택 + 초기화 ── */}
        <div className="dice-app__chips-wrap">
          <div className="dice-app__chips">
            {CHIPS.map(chip => (
                <button
                    key={chip.value}
                    className={`dice-app__chip${selectedChip === chip.value ? ' dice-app__chip--active' : ''}`}
                    style={{ '--chip-color': chip.color } as CSSProperties}
                    {...(chip.value === CHIP_X2    ? { 'data-x2': ''    } : {})}
                    {...(chip.value === CHIP_ALLIN ? { 'data-allin': '' } : {})}
                    onClick={() => setSelectedChip(chip.value)}
                >
                  {chip.label}
                </button>
            ))}
          </div>
          <button className="dice-app__clear-btn" onClick={clearBets} disabled={totalBet === 0 || rolling}>
            초기화
          </button>
        </div>
        <button
          className={`dice-app__roll-btn${canRoll ? '' : ' dice-app__roll-btn--disabled'}`}
          onClick={roll}
          disabled={!canRoll}
        >
          {rolling ? '굴리는 중...' : '굴리기'}
        </button>
      </div>

      {/* ── 결과 오버레이 (바카라 스타일) ── */}
      {overlay && (
        <div className={`dice-app__result-overlay${overlayVisible ? ' dice-app__result-overlay--visible' : ''}`}>
          <div className={`dice-app__result-badge${overlay.net >= 0 ? ' dice-app__result-badge--win' : ' dice-app__result-badge--lose'}`}>
            {overlay.net >= 0 ? '+' : ''}₩{overlay.net.toLocaleString()}
          </div>
          <div className="dice-app__result-sub">합계 {overlay.sum}</div>
        </div>
      )}

      {/* ── 입금/출금 모달 ── */}
      {modal && (
        <div
          className={`dice-app__modal${modalVisible ? ' dice-app__modal--visible' : ''}`}
          onClick={e => { if (e.target === e.currentTarget) closeModal() }}
        >
          <div className="dice-app__modal-box">
            <button className="dice-app__modal-close" onClick={closeModal}>✕</button>
            <div className="dice-app__modal-title">{isDeposit ? '입금' : '출금'}</div>
            <div className="dice-app__modal-balances">
              <div className="dice-app__modal-bal">
                <span className="dice-app__modal-bal-label">보유 현금</span>
                <span className="dice-app__modal-bal-value">₩{assets.toLocaleString()}</span>
              </div>
              <span className="dice-app__modal-arrow">{isDeposit ? '→' : '←'}</span>
              <div className="dice-app__modal-bal dice-app__modal-bal--right">
                <span className="dice-app__modal-bal-label">잔액</span>
                <span className="dice-app__modal-bal-value">₩{balance.toLocaleString()}</span>
              </div>
            </div>
            <div className="dice-app__modal-input-wrap">
              <span className="dice-app__modal-currency">₩</span>
              <input
                className="dice-app__modal-input"
                type="text" inputMode="numeric" placeholder="0"
                value={displayAmt}
                onChange={e => setRawAmount(e.target.value.replace(/[^0-9]/g, ''))}
                onKeyDown={e => e.key === 'Enter' && handleModalConfirm()}
                autoFocus
              />
              {numAmount > 0 && (
                <button className="dice-app__modal-x" onClick={() => setRawAmount('')}>✕</button>
              )}
            </div>
            {numAmount > maxAmount && numAmount > 0 && (
              <p className="dice-app__modal-error">
                {isDeposit ? '보유 현금이 부족합니다' : '잔액이 부족합니다'}
              </p>
            )}
            <div className="dice-app__modal-presets">
              {[10_000, 50_000, 100_000, 500_000, 1_000_000].map(amt => (
                <button key={amt} className="dice-app__modal-preset"
                  onClick={() => setRawAmount(String(Math.min(amt, maxAmount)))}>
                  {amt >= 1_000_000 ? `${amt / 1_000_000}백만` : `${amt / 10_000}만`}
                </button>
              ))}
              <button className="dice-app__modal-preset dice-app__modal-preset--all"
                onClick={() => setRawAmount(String(Math.floor(maxAmount)))}>
                전액
              </button>
            </div>
            <button
              className={`dice-app__modal-confirm${!canConfirm ? ' dice-app__modal-confirm--disabled' : ''}`}
              onClick={handleModalConfirm} disabled={!canConfirm}>
              {isDeposit ? '충전하기' : '환전하기'}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
