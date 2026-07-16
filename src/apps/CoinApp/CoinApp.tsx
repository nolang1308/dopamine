import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import './CoinApp.scss'
import { priceEngine, type Candle } from '../../priceEngine'

export interface FuturesPosition {
  id: string
  direction: 'long' | 'short'
  margin: number
  leverage: number
  entryPrice: number
  liquidationPrice: number
}

// ── 선물 유틸 ──────────────────────────────────────────────────
function calcPnl(pos: FuturesPosition, price: number) {
  const ratio = pos.direction === 'long'
    ? (price - pos.entryPrice) / pos.entryPrice
    : (pos.entryPrice - price) / pos.entryPrice
  return pos.margin * pos.leverage * ratio
}

function calcLiqPrice(dir: 'long' | 'short', entry: number, lev: number) {
  return dir === 'long'
    ? entry * (1 - 1 / lev)
    : entry * (1 + 1 / lev)
}

// ── 가격 엔진 훅 (싱글톤 구독) ────────────────────────────────
function usePriceEngine() {
  const [snapshot, setSnapshot] = useState(() => priceEngine.get())
  useEffect(() => priceEngine.subscribe(() => setSnapshot(priceEngine.get())), [])
  return snapshot
}

// ── 캔들 차트 드로잉 ───────────────────────────────────────────
function drawChart(
  ctx: CanvasRenderingContext2D, w: number, h: number,
  candles: Candle[], cur: Candle | null,
  avgPrice: number, positions: FuturesPosition[],
) {
  const PAD = { top: 12, right: 78, bottom: 32, left: 8 }
  const cw = w - PAD.left - PAD.right
  const ch = h - PAD.top - PAD.bottom
  const MAX = 30

  const all = [...candles, ...(cur ? [cur] : [])].slice(-MAX)
  if (all.length === 0) return

  const prices  = all.flatMap(c => [c.high, c.low])
  const rawMin  = Math.min(...prices)
  const rawMax  = Math.max(...prices)
  const range   = rawMax - rawMin || rawMax * 0.05
  const buf     = range * 0.18
  const pMin    = rawMin - buf
  const pMax    = rawMax + buf

  const toY   = (p: number) => PAD.top + ch * (1 - (p - pMin) / (pMax - pMin))
  const slotW = cw / MAX
  const bodyW = Math.max(2, slotW * 0.55)

  // 배경
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, w, h)

  // 그리드 + 가격 레이블
  for (let i = 0; i <= 5; i++) {
    const y = PAD.top + (ch / 5) * i
    ctx.strokeStyle = 'rgba(0,0,0,0.07)'
    ctx.lineWidth   = 1
    ctx.beginPath(); ctx.moveTo(PAD.left, y); ctx.lineTo(w - PAD.right, y); ctx.stroke()
    const price = pMax - (pMax - pMin) * (i / 5)
    ctx.fillStyle = '#999'; ctx.font = '10px system-ui,sans-serif'; ctx.textAlign = 'left'
    ctx.fillText(`₩${Math.round(price).toLocaleString()}`, w - PAD.right + 6, y + 4)
  }

  // 캔들
  all.forEach((c, idx) => {
    const slot  = MAX - all.length + idx
    const cx    = PAD.left + (slot + 0.5) * slotW
    const isUp  = c.close >= c.open
    ctx.strokeStyle = ctx.fillStyle = isUp ? '#26a69a' : '#ef5350'
    ctx.lineWidth   = 1
    ctx.beginPath(); ctx.moveTo(cx, toY(c.high)); ctx.lineTo(cx, toY(c.low)); ctx.stroke()
    ctx.fillRect(cx - bodyW / 2, Math.min(toY(c.open), toY(c.close)), bodyW, Math.max(1, Math.abs(toY(c.close) - toY(c.open))))
  })

  // 현재가 점선
  if (cur) {
    const py = toY(cur.close)
    ctx.setLineDash([4, 4])
    ctx.strokeStyle = 'rgba(100,100,100,0.45)'; ctx.lineWidth = 1
    ctx.beginPath(); ctx.moveTo(PAD.left, py); ctx.lineTo(w - PAD.right, py); ctx.stroke()
    ctx.setLineDash([])
  }

  // 평단가 라인
  if (avgPrice > 0 && avgPrice >= pMin && avgPrice <= pMax) {
    const py    = toY(avgPrice)
    const label = `평단 ₩${Math.round(avgPrice).toLocaleString()}`
    ctx.setLineDash([3, 5])
    ctx.strokeStyle = 'rgba(160,130,255,0.7)'; ctx.lineWidth = 1
    ctx.beginPath(); ctx.moveTo(PAD.left, py); ctx.lineTo(w - PAD.right, py); ctx.stroke()
    ctx.setLineDash([])
    ctx.font = '10px system-ui,sans-serif'; ctx.textAlign = 'left'
    const tw = ctx.measureText(label).width
    ctx.fillStyle = 'rgba(100,70,200,0.75)'
    ctx.beginPath(); ctx.roundRect(w - PAD.right + 4, py - 8, tw + 8, 16, 3); ctx.fill()
    ctx.fillStyle = '#ddd0ff'; ctx.fillText(label, w - PAD.right + 8, py + 4)
  }

  // 선물 포지션 청산가 라인
  positions.forEach(pos => {
    const lp = pos.liquidationPrice
    if (lp < pMin || lp > pMax) return
    const py    = toY(lp)
    const isLong = pos.direction === 'long'
    const color  = isLong ? 'rgba(239,83,80,0.6)' : 'rgba(38,166,154,0.6)'
    const label  = `청산 ₩${Math.round(lp).toLocaleString()}`
    ctx.setLineDash([2, 6])
    ctx.strokeStyle = color; ctx.lineWidth = 1
    ctx.beginPath(); ctx.moveTo(PAD.left, py); ctx.lineTo(w - PAD.right, py); ctx.stroke()
    ctx.setLineDash([])
    ctx.font = '10px system-ui,sans-serif'; ctx.textAlign = 'left'
    const tw = ctx.measureText(label).width
    ctx.fillStyle = isLong ? 'rgba(180,40,40,0.75)' : 'rgba(20,120,100,0.75)'
    ctx.beginPath(); ctx.roundRect(w - PAD.right + 4, py - 8, tw + 8, 16, 3); ctx.fill()
    ctx.fillStyle = '#fff'; ctx.fillText(label, w - PAD.right + 8, py + 4)
  })

  // 시간 레이블
  ctx.fillStyle = '#999'; ctx.font = '10px system-ui,sans-serif'; ctx.textAlign = 'center'
  all.forEach((c, idx) => {
    if (idx % 5 !== 0) return
    const slot = MAX - all.length + idx
    const cx   = PAD.left + (slot + 0.5) * slotW
    const hh   = Math.floor(c.time / 60) % 24
    const mm   = c.time % 60
    ctx.fillText(`${String(hh).padStart(2,'0')}:${String(mm).padStart(2,'0')}`, cx, PAD.top + ch + 20)
  })
}

// ── CandlestickChart ───────────────────────────────────────────
function CandlestickChart({ candles, currentCandle, coinAvgPrice, positions }: {
  candles: Candle[]; currentCandle: Candle | null; coinAvgPrice: number; positions: FuturesPosition[]
}) {
  const containerRef = useRef<HTMLDivElement>(null)
  const canvasRef    = useRef<HTMLCanvasElement>(null)
  const dprRef       = useRef(1)

  useLayoutEffect(() => {
    const container = containerRef.current
    const canvas    = canvasRef.current
    if (!container || !canvas) return
    function sync() {
      const dpr = window.devicePixelRatio || 1; dprRef.current = dpr
      const { width, height } = container!.getBoundingClientRect()
      canvas!.width  = Math.round(width  * dpr); canvas!.height = Math.round(height * dpr)
      canvas!.style.width = `${width}px`; canvas!.style.height = `${height}px`
    }
    const ro = new ResizeObserver(sync)
    ro.observe(container); sync()
    return () => ro.disconnect()
  }, [])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas || !canvas.width || !canvas.height) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const dpr = dprRef.current
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    ctx.save(); ctx.scale(dpr, dpr)
    drawChart(ctx, canvas.width / dpr, canvas.height / dpr, candles, currentCandle, coinAvgPrice, positions)
    ctx.restore()
  }, [candles, currentCandle, coinAvgPrice, positions])

  return (
    <div ref={containerRef} className="coin-app__chart-container">
      <canvas ref={canvasRef} />
    </div>
  )
}

// ── 현물 거래 패널 ─────────────────────────────────────────────
function SpotPanel({ accountBalance, coinHoldings, coinAvgPrice, currentPrice, onBuy, onSell }: {
  accountBalance: number; coinHoldings: number; coinAvgPrice: number
  currentPrice: number; onBuy: (krw: number) => void; onSell: (krw: number) => void
}) {
  const [tab, setTab]         = useState<'buy' | 'sell'>('buy')
  const [rawAmount, setRaw]   = useState('')

  const isBuy      = tab === 'buy'
  const num        = parseInt(rawAmount.replace(/,/g, ''), 10) || 0
  const holdingKRW = Math.floor(coinHoldings * currentPrice)
  const max        = isBuy ? accountBalance : holdingKRW
  const coinEquiv  = currentPrice > 0 ? num / currentPrice : 0
  const canTrade   = num > 0 && num <= max

  function handleTab(t: typeof tab) { setTab(t); setRaw('') }
  const display = rawAmount ? Number(rawAmount).toLocaleString() : ''

  function exec() { if (!canTrade) return; isBuy ? onBuy(num) : onSell(num); setRaw('') }

  return (
    <div className="coin-app__trading">
      <div className="coin-app__trade-tabs">
        <button className={`coin-app__trade-tab${tab === 'buy' ? ' coin-app__trade-tab--buy' : ''}`} onClick={() => handleTab('buy')}>매수</button>
        <button className={`coin-app__trade-tab${tab === 'sell' ? ' coin-app__trade-tab--sell' : ''}`} onClick={() => handleTab('sell')}>매도</button>
      </div>

      <div className="coin-app__trade-row">
        <span className="coin-app__trade-row-label">{isBuy ? '계좌 잔액' : '보유 코인'}</span>
        <span className="coin-app__trade-row-value">
          {isBuy ? `₩${accountBalance.toLocaleString()}` : `${coinHoldings.toFixed(6)} DOTO`}
        </span>
      </div>

      <div className="coin-app__trade-field">
        <label className="coin-app__trade-field-label">주문금액 (KRW)</label>
        <div className="coin-app__trade-input-row">
          <div className="coin-app__trade-input-wrap">
            <span className="coin-app__trade-currency">₩</span>
            <input className="coin-app__trade-input" type="text" inputMode="numeric" placeholder="0"
              value={display} onChange={e => setRaw(e.target.value.replace(/[^0-9]/g, ''))}
              onKeyDown={e => e.key === 'Enter' && exec()} />
          </div>
          <button className="coin-app__full-btn" onClick={() => setRaw(String(Math.floor(max)))}>전액</button>
        </div>
        <div className="coin-app__trade-preview">≈ {coinEquiv > 0 ? coinEquiv.toFixed(6) : '0.000000'} DOTO</div>
        {num > max && num > 0 && (
          <p className="coin-app__trade-error">{isBuy ? '잔액이 부족합니다' : '보유 코인이 부족합니다'}</p>
        )}
      </div>

      <div className="coin-app__trade-row coin-app__trade-row--secondary">
        <span className="coin-app__trade-row-label">{isBuy ? '보유 코인' : '계좌 잔액'}</span>
        <span className="coin-app__trade-row-value">
          {isBuy ? `${coinHoldings.toFixed(6)} DOTO` : `₩${accountBalance.toLocaleString()}`}
        </span>
      </div>

      {coinHoldings > 0 && coinAvgPrice > 0 && (() => {
        const pnl    = (currentPrice - coinAvgPrice) / coinAvgPrice * 100
        const pnlKrw = (currentPrice - coinAvgPrice) * coinHoldings
        const up     = pnl >= 0
        return (
          <div className="coin-app__trade-avg">
            <div className="coin-app__trade-row">
              <span className="coin-app__trade-row-label">평균 단가</span>
              <span className="coin-app__trade-row-value">₩{Math.round(coinAvgPrice).toLocaleString()}</span>
            </div>
            <div className="coin-app__trade-row">
              <span className="coin-app__trade-row-label">평가손익</span>
              <span className={`coin-app__trade-pnl${up ? ' coin-app__trade-pnl--up' : ' coin-app__trade-pnl--down'}`}>
                {up ? '+' : ''}{Math.round(pnlKrw).toLocaleString()}원 ({up ? '+' : ''}{pnl.toFixed(2)}%)
              </span>
            </div>
          </div>
        )
      })()}

      <button
        className={`coin-app__trade-btn${isBuy ? ' coin-app__trade-btn--buy' : ' coin-app__trade-btn--sell'}${!canTrade ? ' coin-app__trade-btn--off' : ''}`}
        onClick={exec} disabled={!canTrade}
      >{isBuy ? '매수하기' : '매도하기'}</button>
    </div>
  )
}

// ── 선물 거래 패널 ─────────────────────────────────────────────
const LEVERAGES = [2, 5, 10, 20, 50]

function FuturesPanel({ accountBalance, currentPrice, onOpen }: {
  accountBalance: number; currentPrice: number
  onOpen: (dir: 'long' | 'short', margin: number, lev: number) => void
}) {
  const [dir, setDir] = useState<'long' | 'short'>('long')
  const [lev, setLev] = useState(5)
  const [rawMargin, setRaw] = useState('')

  const margin   = parseInt(rawMargin.replace(/,/g, ''), 10) || 0
  const posSize  = margin * lev
  const liqPrice = margin > 0 && currentPrice > 0 ? calcLiqPrice(dir, currentPrice, lev) : 0
  const canOpen  = margin > 0 && margin <= accountBalance
  const display  = rawMargin ? Number(rawMargin).toLocaleString() : ''

  function exec() { if (!canOpen) return; onOpen(dir, margin, lev); setRaw('') }

  return (
    <div className="coin-app__trading">
      <div className="coin-app__trade-tabs">
        <button className={`coin-app__trade-tab${dir === 'long' ? ' coin-app__trade-tab--buy' : ''}`} onClick={() => setDir('long')}>롱 (매수)</button>
        <button className={`coin-app__trade-tab${dir === 'short' ? ' coin-app__trade-tab--sell' : ''}`} onClick={() => setDir('short')}>숏 (매도)</button>
      </div>

      <div className="coin-app__trade-row">
        <span className="coin-app__trade-row-label">계좌 잔액</span>
        <span className="coin-app__trade-row-value">₩{accountBalance.toLocaleString()}</span>
      </div>

      {/* 레버리지 */}
      <div className="coin-app__leverage">
        <span className="coin-app__trade-field-label">레버리지</span>
        <div className="coin-app__leverage-btns">
          {LEVERAGES.map(l => (
            <button key={l}
              className={`coin-app__leverage-btn${lev === l ? ' coin-app__leverage-btn--active' : ''}`}
              onClick={() => setLev(l)}
            >{l}x</button>
          ))}
        </div>
      </div>

      {/* 증거금 입력 */}
      <div className="coin-app__trade-field">
        <label className="coin-app__trade-field-label">증거금 (KRW)</label>
        <div className="coin-app__trade-input-row">
          <div className="coin-app__trade-input-wrap">
            <span className="coin-app__trade-currency">₩</span>
            <input className="coin-app__trade-input" type="text" inputMode="numeric" placeholder="0"
              value={display} onChange={e => setRaw(e.target.value.replace(/[^0-9]/g, ''))}
              onKeyDown={e => e.key === 'Enter' && exec()} />
          </div>
          <button className="coin-app__full-btn" onClick={() => setRaw(String(Math.floor(accountBalance)))}>전액</button>
        </div>
        {margin > accountBalance && margin > 0 && (
          <p className="coin-app__trade-error">잔액이 부족합니다</p>
        )}
      </div>

      {/* 미리보기 */}
      {margin > 0 && (
        <div className="coin-app__futures-preview">
          <div className="coin-app__futures-preview-row">
            <span>포지션 크기</span>
            <span>₩{posSize.toLocaleString()}</span>
          </div>
          <div className="coin-app__futures-preview-row">
            <span>청산가</span>
            <span className={dir === 'long' ? 'color-down' : 'color-up'}>
              ₩{Math.round(liqPrice).toLocaleString()}
            </span>
          </div>
        </div>
      )}

      <button
        className={`coin-app__trade-btn${dir === 'long' ? ' coin-app__trade-btn--buy' : ' coin-app__trade-btn--sell'}${!canOpen ? ' coin-app__trade-btn--off' : ''}`}
        onClick={exec} disabled={!canOpen}
      >{dir === 'long' ? '롱 포지션 열기' : '숏 포지션 열기'}</button>
    </div>
  )
}

// ── 포지션 카드 ────────────────────────────────────────────────
function PositionCard({ pos, currentPrice, onClose }: {
  pos: FuturesPosition; currentPrice: number; onClose: () => void
}) {
  const pnl    = calcPnl(pos, currentPrice)
  const pnlPct = (pnl / pos.margin) * 100
  const up     = pnl >= 0
  const isLong = pos.direction === 'long'

  return (
    <div className="coin-app__position">
      <div className="coin-app__position-header">
        <span className={`coin-app__position-badge${isLong ? ' coin-app__position-badge--long' : ' coin-app__position-badge--short'}`}>
          {isLong ? '롱' : '숏'} {pos.leverage}x
        </span>
        <span className="coin-app__position-margin">증거금 ₩{pos.margin.toLocaleString()}</span>
        <button className="coin-app__position-close" onClick={onClose}>청산</button>
      </div>
      <div className="coin-app__position-prices">
        <span className="coin-app__position-label">진입</span>
        <span>₩{Math.round(pos.entryPrice).toLocaleString()}</span>
        <span className="coin-app__position-label" style={{ marginLeft: 6 }}>청산가</span>
        <span className={isLong ? 'color-down' : 'color-up'}>₩{Math.round(pos.liquidationPrice).toLocaleString()}</span>
      </div>
      <div className={`coin-app__position-pnl${up ? ' up' : ' down'}`}>
        {up ? '+' : ''}{Math.round(pnl).toLocaleString()}원&nbsp;
        <span className="coin-app__position-pct">({up ? '+' : ''}{pnlPct.toFixed(2)}%)</span>
      </div>
    </div>
  )
}

// ── CoinApp ────────────────────────────────────────────────────
interface CoinAppProps {
  assets: number
  accountBalance: number
  coinHoldings: number
  coinAvgPrice: number
  futuresPositions: FuturesPosition[]
  onDeposit: (amount: number) => void
  onWithdraw: (amount: number) => void
  onBuyCoin: (coinAmount: number, krwCost: number) => void
  onSellCoin: (coinAmount: number, krwGain: number) => void
  onOpenFutures: (pos: Omit<FuturesPosition, 'id'>) => void
  onCloseFutures: (id: string, returnAmount: number) => void
  onLiquidateFutures: (id: string) => void
}

type ModalType = 'deposit' | 'withdraw'

function CoinApp({
  assets, accountBalance, coinHoldings, coinAvgPrice,
  futuresPositions, onDeposit, onWithdraw,
  onBuyCoin, onSellCoin, onOpenFutures, onCloseFutures, onLiquidateFutures,
}: CoinAppProps) {
  const { candles, currentCandle, currentPrice } = usePriceEngine()

  const [marketTab, setMarketTab] = useState<'spot' | 'futures'>('spot')
  const [modal,     setModal]     = useState<ModalType | null>(null)
  const [visible,   setVisible]   = useState(false)
  const [rawAmount, setRawAmount] = useState('')
  const inputRef        = useRef<HTMLInputElement>(null)
  const initialPriceRef = useRef(priceEngine.getInitialPrice())

  // 청산 체크
  useEffect(() => {
    futuresPositions.forEach(pos => {
      const triggered = pos.direction === 'long'
        ? currentPrice <= pos.liquidationPrice
        : currentPrice >= pos.liquidationPrice
      if (triggered) onLiquidateFutures(pos.id)
    })
  }, [currentPrice, futuresPositions, onLiquidateFutures])

  // 모달 애니메이션
  useEffect(() => {
    if (!modal) return
    const raf = requestAnimationFrame(() => setVisible(true))
    return () => cancelAnimationFrame(raf)
  }, [modal])
  useEffect(() => { if (visible) inputRef.current?.focus() }, [visible])

  function openModal(type: ModalType) { setRawAmount(''); setVisible(false); setModal(type) }
  function closeModal()               { setVisible(false); setTimeout(() => setModal(null), 260) }

  const isDeposit  = modal === 'deposit'
  const maxAmount  = isDeposit ? assets : accountBalance
  const numAmount  = parseInt(rawAmount.replace(/[^0-9]/g, ''), 10) || 0
  const canConfirm = numAmount > 0 && numAmount <= maxAmount
  const displayAmt = rawAmount ? Number(rawAmount.replace(/[^0-9]/g, '')).toLocaleString() : ''

  function handleConfirm() {
    if (!canConfirm) return
    isDeposit ? onDeposit(numAmount) : onWithdraw(numAmount)
    closeModal()
  }

  function handleBuy(krw: number) {
    if (currentPrice <= 0) return
    onBuyCoin(krw / currentPrice, krw)
  }

  function handleSell(krw: number) {
    if (currentPrice <= 0) return
    onSellCoin(krw / currentPrice, krw)
  }

  function handleOpenFutures(dir: 'long' | 'short', margin: number, lev: number) {
    if (currentPrice <= 0) return
    onOpenFutures({
      direction: dir, margin, leverage: lev,
      entryPrice: currentPrice,
      liquidationPrice: calcLiqPrice(dir, currentPrice, lev),
    })
  }

  function handleCloseFutures(pos: FuturesPosition) {
    const pnl          = calcPnl(pos, currentPrice)
    const returnAmount = Math.max(0, pos.margin + pnl)
    onCloseFutures(pos.id, returnAmount)
  }

  const priceChange  = (currentPrice - initialPriceRef.current) / initialPriceRef.current * 100
  const holdingValue = coinHoldings * currentPrice

  return (
    <div className="coin-app">
      {/* 헤더 */}
      <div className="coin-app__header">
        <div className="coin-app__balance">
          <span className="coin-app__balance-label">계좌 잔액</span>
          <span className="coin-app__balance-value">₩{accountBalance.toLocaleString()}</span>
        </div>
        <div className="coin-app__header-actions">
          <button className="coin-app__header-btn coin-app__header-btn--deposit" onClick={() => openModal('deposit')}>입금하기</button>
          <button className="coin-app__header-btn coin-app__header-btn--withdraw" onClick={() => openModal('withdraw')}>출금하기</button>
        </div>
      </div>

      {/* 티커 */}
      <div className="coin-app__ticker">
        <span className="coin-app__ticker-name">오늘코인<span className="coin-app__ticker-symbol">DOTO</span></span>
        <span className="coin-app__ticker-price">₩{Math.round(currentPrice).toLocaleString()}</span>
        <span className={`coin-app__ticker-change${priceChange >= 0 ? ' up' : ' down'}`}>
          {priceChange >= 0 ? '▲' : '▼'} {Math.abs(priceChange).toFixed(2)}%
        </span>
        {coinHoldings > 0 && (
          <span className="coin-app__ticker-holding">
            보유 {coinHoldings.toFixed(4)} DOTO · ₩{Math.round(holdingValue).toLocaleString()}
          </span>
        )}
      </div>

      {/* 바디 */}
      <div className="coin-app__body">
        <div className="coin-app__chart-area">
          <CandlestickChart
            candles={candles} currentCandle={currentCandle}
            coinAvgPrice={coinAvgPrice} positions={futuresPositions}
          />
        </div>

        <div className="coin-app__panel-area">
          {/* 현물/선물 탭 */}
          <div className="coin-app__market-tabs">
            <button className={`coin-app__market-tab${marketTab === 'spot' ? ' coin-app__market-tab--active' : ''}`} onClick={() => setMarketTab('spot')}>현물</button>
            <button className={`coin-app__market-tab${marketTab === 'futures' ? ' coin-app__market-tab--active' : ''}`} onClick={() => setMarketTab('futures')}>선물</button>
          </div>

          {marketTab === 'spot' ? (
            <SpotPanel
              accountBalance={accountBalance} coinHoldings={coinHoldings}
              coinAvgPrice={coinAvgPrice} currentPrice={currentPrice}
              onBuy={handleBuy} onSell={handleSell}
            />
          ) : (
            <FuturesPanel
              accountBalance={accountBalance} currentPrice={currentPrice}
              onOpen={handleOpenFutures}
            />
          )}

          {/* 보유 포지션 목록 */}
          {futuresPositions.length > 0 && (
            <div className="coin-app__positions">
              <div className="coin-app__positions-title">
                보유 포지션 <span className="coin-app__positions-count">{futuresPositions.length}</span>
              </div>
              {futuresPositions.map(pos => (
                <PositionCard
                  key={pos.id} pos={pos} currentPrice={currentPrice}
                  onClose={() => handleCloseFutures(pos)}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* 입금/출금 모달 */}
      {modal && (
        <div
          className={`coin-app__overlay${visible ? ' coin-app__overlay--visible' : ''}`}
          onClick={e => { if (e.target === e.currentTarget) closeModal() }}
        >
          <div className={`coin-app__modal${visible ? ' coin-app__modal--visible' : ''}`}>
            <h2 className="coin-app__modal-title">{isDeposit ? '입금하기' : '출금하기'}</h2>
            <div className="coin-app__modal-info-row">
              <span className="coin-app__modal-info-label">현재 보유자산</span>
              <span className="coin-app__modal-info-value">₩{assets.toLocaleString()}</span>
            </div>
            <div className="coin-app__modal-field">
              <label className="coin-app__modal-field-label">송금금액</label>
              <div className="coin-app__modal-input-row">
                <div className="coin-app__modal-input-wrap">
                  <span className="coin-app__modal-currency">₩</span>
                  <input ref={inputRef} className="coin-app__modal-input" type="text" inputMode="numeric" placeholder="0"
                    value={displayAmt}
                    onChange={e => setRawAmount(e.target.value.replace(/[^0-9]/g, ''))}
                    onKeyDown={e => e.key === 'Enter' && handleConfirm()} />
                </div>
                <button className="coin-app__full-btn" onClick={() => setRawAmount(String(Math.floor(maxAmount)))}>전액</button>
              </div>
              {numAmount > maxAmount && numAmount > 0 && (
                <p className="coin-app__modal-error">{isDeposit ? '보유자산이 부족합니다' : '계좌 잔액이 부족합니다'}</p>
              )}
            </div>
            <div className="coin-app__modal-info-row">
              <span className="coin-app__modal-info-label">보유자 잔액</span>
              <span className="coin-app__modal-info-value">₩{accountBalance.toLocaleString()}</span>
            </div>
            <button
              className={`coin-app__confirm-btn coin-app__confirm-btn--${isDeposit ? 'deposit' : 'withdraw'}${!canConfirm ? ' coin-app__confirm-btn--disabled' : ''}`}
              onClick={handleConfirm} disabled={!canConfirm}
            >{isDeposit ? '입금하기' : '출금하기'}</button>
          </div>
        </div>
      )}
    </div>
  )
}

export default CoinApp
