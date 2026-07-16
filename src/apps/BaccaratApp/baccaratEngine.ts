// 바카라 게임 엔진 싱글톤
// priceEngine.ts와 같은 패턴: 컴포넌트 생명주기와 무관하게 항상 실행
import { time } from '../../time'

export type BetZone    = 'player' | 'banker' | 'tie'
export type Phase      = 'betting' | 'dealing' | 'result'
export type RoundResult = 'player' | 'banker' | 'tie'

export interface Card {
  suit: string
  rank: string
  value: number
}

export interface BaccaratState {
  phase: Phase
  timer: number
  timerFading: boolean
  bets: Record<BetZone, number>
  lastBets: Record<BetZone, number>
  revealedP: Card[]
  revealedB: Card[]
  roundResult: RoundResult | null
  resultMsg: string
  history: RoundResult[]
}

export interface BetResult {
  bets: { player: number; banker: number; tie: number }
  winner: RoundResult
  pay: number
  totalBet: number
}

interface BalanceBridge {
  getBalance: () => number
  onUpdate: (delta: number) => void
  onBetResult?: (result: BetResult) => void
}

// ── 카드 유틸 ────────────────────────────────────────────
const SUITS = ['♠', '♥', '♦', '♣']
const RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K']
const BETTING_SECS = 15

function getCardValue(rank: string): number {
  if (['10', 'J', 'Q', 'K'].includes(rank)) return 0
  if (rank === 'A') return 1
  return parseInt(rank)
}

function drawCard(): Card {
  const suit = SUITS[Math.floor(Math.random() * 4)]
  const rank = RANKS[Math.floor(Math.random() * 13)]
  return { suit, rank, value: getCardValue(rank) }
}

function calcScore(cards: Card[]): number {
  return cards.reduce((s, c) => s + c.value, 0) % 10
}

// ── 내부 상태 ─────────────────────────────────────────────
let _phase: Phase        = 'betting'
let _timer               = BETTING_SECS
let _timerFading         = false
let _bets: Record<BetZone, number>     = { player: 0, banker: 0, tie: 0 }
let _lastBets: Record<BetZone, number> = { player: 0, banker: 0, tie: 0 }
let _revealedP: Card[]   = []
let _revealedB: Card[]   = []
let _roundResult: RoundResult | null = null
let _resultMsg           = ''
let _history: RoundResult[] = []

let _bridge: BalanceBridge | null = null
let _bettingStartSec: number | null = null
let _lastTimerDisplay    = BETTING_SECS
let _dealing             = false

const _subs = new Set<() => void>()

function notify() { _subs.forEach(fn => fn()) }

function snapshot(): BaccaratState {
  return {
    phase: _phase, timer: _timer, timerFading: _timerFading,
    bets: { ..._bets }, lastBets: { ..._lastBets },
    revealedP: [..._revealedP], revealedB: [..._revealedB],
    roundResult: _roundResult, resultMsg: _resultMsg,
    history: [..._history],
  }
}

function startBetting() {
  _bettingStartSec  = time.get().totalGameSeconds
  _lastTimerDisplay = BETTING_SECS
  _phase       = 'betting'
  _timer       = BETTING_SECS
  _timerFading = false
  notify()
}

function startDeal() {
  _dealing = true
  _timerFading = false
  const cb       = { ..._bets }
  const totalBet = cb.player + cb.banker + cb.tie

  _phase     = 'dealing'
  _bets      = { player: 0, banker: 0, tie: 0 }
  _revealedP = []
  _revealedB = []
  _roundResult = null
  _resultMsg   = ''
  notify()

  if (totalBet > 0) _bridge?.onUpdate(-totalBet)

  let pCards: Card[] = [drawCard(), drawCard()]
  let bCards: Card[] = [drawCard(), drawCard()]
  let pScore = calcScore(pCards)
  let bScore = calcScore(bCards)

  if (pScore < 8 && bScore < 8) {
    let p3rd: Card | null = null
    if (pScore <= 5) {
      p3rd  = drawCard()
      pCards = [...pCards, p3rd]
      pScore = calcScore(pCards)
    }
    let bDraw = false
    if (!p3rd) {
      bDraw = bScore <= 5
    } else {
      const v = p3rd.value
      if (bScore <= 2)                              bDraw = true
      else if (bScore === 3 && v !== 8)             bDraw = true
      else if (bScore === 4 && v >= 2 && v <= 7)   bDraw = true
      else if (bScore === 5 && v >= 4 && v <= 7)   bDraw = true
      else if (bScore === 6 && v >= 6 && v <= 7)   bDraw = true
    }
    if (bDraw) {
      bCards = [...bCards, drawCard()]
      bScore = calcScore(bCards)
    }
  }

  // 카드 순차 공개 (시각 애니메이션용)
  const step = 520
  let t = 450
  setTimeout(() => { _revealedP = [pCards[0]];       notify() }, t); t += step
  setTimeout(() => { _revealedB = [bCards[0]];       notify() }, t); t += step
  setTimeout(() => { _revealedP = pCards.slice(0,2); notify() }, t); t += step
  setTimeout(() => { _revealedB = bCards.slice(0,2); notify() }, t); t += step
  if (pCards.length > 2) { setTimeout(() => { _revealedP = [...pCards]; notify() }, t); t += step }
  if (bCards.length > 2) { setTimeout(() => { _revealedB = [...bCards]; notify() }, t); t += step }

  setTimeout(() => {
    const w: RoundResult = pScore > bScore ? 'player' : bScore > pScore ? 'banker' : 'tie'
    _roundResult = w
    _lastBets    = { ...cb }
    _history     = [..._history, w].slice(-50)

    let pay = 0
    if (w === 'player' && cb.player > 0) pay += cb.player * 2
    if (w === 'banker' && cb.banker > 0) pay += Math.floor(cb.banker * 1.95)
    if (w === 'tie') {
      if (cb.tie > 0) pay += cb.tie * 9
      pay += cb.player + cb.banker
    }
    if (pay > 0) _bridge?.onUpdate(pay)
    if (totalBet > 0) _bridge?.onBetResult?.({ bets: cb, winner: w, pay, totalBet })

    const net = pay - totalBet
    if (totalBet === 0)             _resultMsg = ''
    else if (w === 'tie' && cb.tie === 0) _resultMsg = 'PUSH'
    else _resultMsg = net >= 0
      ? `+₩${net.toLocaleString()}`
      : `-₩${Math.abs(net).toLocaleString()}`

    _phase = 'result'
    notify()

    setTimeout(() => {
      _revealedP   = []
      _revealedB   = []
      _roundResult = null
      _resultMsg   = ''
      _dealing     = false
      startBetting()
    }, 3500)
  }, t + 300)
}

// ── time 구독 (모듈 로드 시 1회 등록, 항상 실행) ────────────
time.subscribe(() => {
  if (_phase !== 'betting' || _bettingStartSec === null) return

  const elapsed   = time.get().totalGameSeconds - _bettingStartSec
  // 실제 1초 = 게임 60초 기준으로 환산
  const remaining = Math.max(0, BETTING_SECS - Math.floor(elapsed / 180))

  if (remaining === _lastTimerDisplay) return
  _lastTimerDisplay = remaining
  _timer = remaining
  notify()

  if (remaining === 0 && !_dealing) {
    _bettingStartSec = null
    _timerFading = true
    notify()
    setTimeout(() => startDeal(), 650)
  }
})

// ── 공개 API ─────────────────────────────────────────────
export const baccaratEngine = {
  getState: (): BaccaratState => snapshot(),

  subscribe(fn: () => void): () => void {
    _subs.add(fn)
    return () => { _subs.delete(fn) }
  },

  /** InGame에서 한 번 등록 — 잔액 읽기/업데이트 브릿지 */
  setBridge(bridge: BalanceBridge) {
    _bridge = bridge
  },

  /** 새 게임 시작 시 모든 상태 초기화 */
  reset() {
    _phase           = 'betting'
    _timer           = BETTING_SECS
    _timerFading     = false
    _bets            = { player: 0, banker: 0, tie: 0 }
    _lastBets        = { player: 0, banker: 0, tie: 0 }
    _revealedP       = []
    _revealedB       = []
    _roundResult     = null
    _resultMsg       = ''
    _history         = []
    _bettingStartSec = null
    _lastTimerDisplay = BETTING_SECS
    _dealing         = false
    notify()
  },

  /** InGame의 useEffect에서 time.start() 직후 호출 */
  start() {
    if (_bettingStartSec === null && !_dealing) startBetting()
  },

  placeBet(zone: BetZone, amount: number): boolean {
    if (_phase !== 'betting' || amount <= 0) return false
    const total   = _bets.player + _bets.banker + _bets.tie
    const balance = _bridge?.getBalance() ?? 0
    if (total + amount > balance) return false
    _bets = { ..._bets, [zone]: _bets[zone] + amount }
    notify()
    return true
  },

  clearBets() {
    if (_phase !== 'betting') return
    _bets = { player: 0, banker: 0, tie: 0 }
    notify()
  },
}
