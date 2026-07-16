// 도토리코인 가격 엔진 싱글톤
// time.ts와 동일한 패턴: 모듈 임포트 시 구독 등록, 컴포넌트 생명주기와 무관하게 작동

import { time } from './time'

export interface Candle {
  time: number   // 캔들 시작 게임분
  open: number; high: number; low: number; close: number
}

export interface PriceSnapshot {
  candles: Candle[]
  currentCandle: Candle | null
  currentPrice: number
}

const INITIAL_PRICE  = 10_000
const CANDLE_MINUTES = 10

let _price     = INITIAL_PRICE
let _completed: Candle[] = []
let _cur: Candle | null  = null
let _lastPeriod = -1
let _lastSec    = -1

const _subs = new Set<() => void>()

// time 싱글톤에 구독 — time.start() 이후부터 업데이트 수신
time.subscribe(() => {
  const t      = time.get()
  const sec    = Math.floor(t.totalGameSeconds)
  const min    = Math.floor(t.totalGameSeconds / 60)
  const period = Math.floor(min / CANDLE_MINUTES)

  // 게임 1초마다 가격 갱신
  if (sec !== _lastSec) {
    _price   = Math.max(100, _price * (1 + (Math.random() - 0.497) * 0.006))
    _lastSec = sec
  }

  // 새 캔들 기간
  if (period !== _lastPeriod) {
    if (_cur) _completed = [..._completed.slice(-59), { ..._cur, close: _price }]
    _cur = { time: period * CANDLE_MINUTES, open: _price, high: _price, low: _price, close: _price }
    _lastPeriod = period
  }

  if (_cur) {
    _cur.high  = Math.max(_cur.high, _price)
    _cur.low   = Math.min(_cur.low,  _price)
    _cur.close = _price
  }

  _subs.forEach(fn => fn())
})

export const priceEngine = {
  get(): PriceSnapshot {
    return {
      candles:       _completed,
      currentCandle: _cur ? { ..._cur } : null,
      currentPrice:  _price,
    }
  },

  subscribe(fn: () => void): () => void {
    _subs.add(fn)
    return () => { _subs.delete(fn) }
  },

  getInitialPrice() { return INITIAL_PRICE },
}
