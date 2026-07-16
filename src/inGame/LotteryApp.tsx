import { useState } from 'react'
import { useTime } from '../useTime'
import {
  LOTTERY_TICKET_PRICE,
  ballColor, ballTextColor, formatWon, pickNumbers,
  type LotteryDraw, type LotteryAnimState,
} from './lotteryEngine'
import './LotteryApp.scss'

interface Props {
  assets: number
  onSpend: (amount: number) => void
  pending: number[][]
  onAddTicket: (ticket: number[]) => void
  history: LotteryDraw[]
  onClaim: (id: number) => void
  anim: LotteryAnimState
}

type Tab = 'buy' | 'history'

export default function LotteryApp({ assets, onSpend, pending, onAddTicket, history, onClaim, anim }: Props) {
  const t = useTime()
  const [tab, setTab] = useState<Tab>('buy')
  const [slip, setSlip] = useState<number[]>([])

  const timeStr  = `${String(t.hour).padStart(2, '0')}:${String(t.minute).padStart(2, '0')}`
  const nextHour = t.minute === 0 ? t.hour : (t.hour + 1) % 24
  const minsLeft = t.minute === 0 ? 60 : 60 - t.minute

  const isDrawing = anim.phase !== 'idle'

  function toggleNum(n: number) {
    setSlip(prev => {
      if (prev.includes(n)) return prev.filter(x => x !== n)
      if (prev.length >= 6) return prev
      return [...prev, n]
    })
  }

  function autoFill() { setSlip(pickNumbers(6)) }
  function clearSlip() { setSlip([]) }

  function purchase() {
    if (slip.length !== 6 || assets < LOTTERY_TICKET_PRICE) return
    onSpend(LOTTERY_TICKET_PRICE)
    onAddTicket([...slip])
    setSlip([])
  }

  const canBuy = !isDrawing && slip.length === 6 && assets >= LOTTERY_TICKET_PRICE

  const unclaimedWins = history.filter(d => !d.claimed && d.totalWin > 0)
  const totalUnclaimed = unclaimedWins.reduce((s, d) => s + d.totalWin, 0)

  return (
    <div className="lottery">
      {/* ── 헤더 ─────────────────────────────────────────── */}
      <div className="lottery__header">
        <div className="lottery__title">행운복권 <span>6/45</span></div>
        <div className="lottery__clock">{timeStr}</div>
      </div>

      {/* ── 추첨 상태 패널 ────────────────────────────────── */}
      <div className="lottery__draw-panel">
        {anim.phase === 'idle' && (
          <div className="lottery__countdown">
            <span className="lottery__countdown-label">다음 추첨</span>
            <span className="lottery__countdown-time">
              {String(nextHour).padStart(2, '0')}:00
            </span>
            <span className="lottery__countdown-left">({minsLeft}분 후)</span>
          </div>
        )}

        {anim.phase === 'mixing' && (
          <div className="lottery__mixing">
            <p className="lottery__mixing-label">추첨 진행 중...</p>
            <div className="lottery__drum">
              {Array.from({ length: 45 }, (_, i) => i + 1).map(n => (
                <div
                  key={n}
                  className="lottery__drum-ball"
                  style={{
                    background: ballColor(n),
                    color: ballTextColor(n),
                    animationDelay: `${((n * 137) % 500)}ms`,
                    animationDuration: `${0.35 + (n * 0.013) % 0.3}s`,
                    '--dx': `${((n * 11) % 14) - 7}px`,
                    '--dy': `${((n * 17) % 14) - 7}px`,
                  } as React.CSSProperties}
                >
                  {n}
                </div>
              ))}
            </div>
          </div>
        )}

        {(anim.phase === 'revealing' || anim.phase === 'result') && (
          <div className="lottery__reveal">
            <p className="lottery__reveal-label">
              {anim.phase === 'revealing' ? '당첨 번호 추첨 중' : '추첨 완료'}
            </p>
            <div className="lottery__reveal-balls">
              {anim.drawn.slice(0, Math.min(anim.revealCount, 6)).map((n, i) => (
                <div key={i} className="lottery__reveal-ball lottery__reveal-ball--appear"
                  style={{ background: ballColor(n), color: ballTextColor(n) }}>
                  {n}
                </div>
              ))}
              {anim.revealCount >= 7 && anim.bonus !== null && (
                <>
                  <span className="lottery__bonus-sep">+</span>
                  <div className="lottery__reveal-ball lottery__reveal-ball--bonus lottery__reveal-ball--appear"
                    style={{ background: ballColor(anim.bonus), color: ballTextColor(anim.bonus) }}>
                    {anim.bonus}
                  </div>
                </>
              )}
            </div>
          </div>
        )}
      </div>

      {/* ── 탭 ───────────────────────────────────────────── */}
      <div className="lottery__tabs">
        <button
          className={`lottery__tab${tab === 'buy' ? ' lottery__tab--active' : ''}`}
          onClick={() => setTab('buy')}
        >
          번호 선택
        </button>
        <button
          className={`lottery__tab${tab === 'history' ? ' lottery__tab--active' : ''}${unclaimedWins.length > 0 ? ' lottery__tab--badge' : ''}`}
          onClick={() => setTab('history')}
          data-badge={unclaimedWins.length > 0 ? unclaimedWins.length : undefined}
        >
          당첨 결과
        </button>
      </div>

      {/* ── 번호 선택 탭 ─────────────────────────────────── */}
      {tab === 'buy' && (
        <>
          <div className={`lottery__slip${isDrawing ? ' lottery__slip--locked' : ''}`}>
            <div className="lottery__slip-header">
              <span className="lottery__slip-title-text">번호 선택</span>
              <span className="lottery__slip-price">1게임 {formatWon(LOTTERY_TICKET_PRICE)}</span>
            </div>

            <div className="lottery__preview">
              {Array.from({ length: 6 }, (_, i) => {
                const n = slip[i]
                return n !== undefined ? (
                  <div key={i} className="lottery__preview-ball"
                    style={{ background: ballColor(n), color: ballTextColor(n) }}>
                    {n}
                  </div>
                ) : (
                  <div key={i} className="lottery__preview-empty" />
                )
              })}
              <div className="lottery__preview-actions">
                <button className="lottery__action-btn" onClick={autoFill}>자동</button>
                <button className="lottery__action-btn lottery__action-btn--ghost"
                  onClick={clearSlip} disabled={slip.length === 0}>초기화</button>
              </div>
            </div>

            <div className="lottery__game-grid">
              {Array.from({ length: 45 }, (_, i) => i + 1).map(n => {
                const sel  = slip.includes(n)
                const full = !sel && slip.length >= 6
                return (
                  <button
                    key={n}
                    className={`lottery__num-btn${sel ? ' lottery__num-btn--sel' : ''}${full ? ' lottery__num-btn--full' : ''}`}
                    style={{ '--ball': ballColor(n), '--ball-text': ballTextColor(n) } as React.CSSProperties}
                    onClick={() => toggleNum(n)}
                    disabled={full || isDrawing}
                  >
                    {n}
                  </button>
                )
              })}
            </div>

            <div className="lottery__purchase-wrap">
              <button className="lottery__purchase-btn" onClick={purchase} disabled={!canBuy}>
                {slip.length < 6
                  ? `${slip.length} / 6 선택 중`
                  : `구매하기 · ${formatWon(LOTTERY_TICKET_PRICE)}`
                }
              </button>
            </div>
          </div>

          {/* 대기 티켓 */}
          {pending.length > 0 && (
            <div className="lottery__pending">
              <div className="lottery__pending-header">
                <span className="lottery__pending-title">대기 중인 복권</span>
                <span className="lottery__pending-badge">{pending.length}게임</span>
              </div>
              {pending.map((g, i) => (
                <div key={i} className="lottery__ticket">
                  <span className="lottery__ticket-no">#{i + 1}</span>
                  <div className="lottery__ticket-balls">
                    {g.map(n => (
                      <span key={n} className="lottery__ticket-ball"
                        style={{ background: ballColor(n), color: ballTextColor(n) }}>{n}</span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {/* ── 당첨 결과 탭 ─────────────────────────────────── */}
      {tab === 'history' && (
        <div className="lottery__history">
          {/* 미수령 당첨금 */}
          {unclaimedWins.length > 0 && (
            <div className="lottery__unclaimed">
              <div className="lottery__unclaimed-header">
                <span className="lottery__unclaimed-title">🎉 미수령 당첨금</span>
                <span className="lottery__unclaimed-total">{formatWon(totalUnclaimed)}</span>
              </div>
              {unclaimedWins.map(draw => (
                <div key={draw.id} className="lottery__unclaimed-row">
                  <div className="lottery__unclaimed-info">
                    <span className="lottery__unclaimed-time">{draw.timeLabel}</span>
                    <div className="lottery__unclaimed-balls">
                      {draw.numbers.map(n => (
                        <span key={n} className="lottery__mini-ball"
                          style={{ background: ballColor(n), color: ballTextColor(n) }}>{n}</span>
                      ))}
                      <span className="lottery__bonus-sep">+</span>
                      <span className="lottery__mini-ball lottery__mini-ball--bonus"
                        style={{ background: ballColor(draw.bonus), color: ballTextColor(draw.bonus) }}>{draw.bonus}</span>
                    </div>
                    <span className="lottery__unclaimed-amount">{formatWon(draw.totalWin)}</span>
                  </div>
                  <button className="lottery__claim-btn" onClick={() => onClaim(draw.id)}>
                    수령
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* 전체 이력 */}
          <div className="lottery__history-list">
            <p className="lottery__history-label">전체 추첨 내역</p>
            {history.length === 0 && (
              <p className="lottery__history-empty">추첨 내역이 없습니다.</p>
            )}
            {history.map(draw => (
              <div key={draw.id} className={`lottery__history-row${draw.totalWin > 0 ? ' lottery__history-row--win' : ''}`}>
                {/* 회차 헤더 */}
                <div className="lottery__history-row-top">
                  <span className="lottery__history-time">{draw.timeLabel}</span>
                  {draw.totalWin > 0 ? (
                    <span className={`lottery__history-result${draw.claimed ? ' --claimed' : ' --win'}`}>
                      {draw.claimed ? `✓ ${formatWon(draw.totalWin)} 수령완료` : `🎉 ${formatWon(draw.totalWin)}`}
                    </span>
                  ) : draw.tickets.length > 0 ? (
                    <span className="lottery__history-result --lose">낙첨</span>
                  ) : (
                    <span className="lottery__history-result --no-ticket">미구매</span>
                  )}
                </div>

                {/* 당첨 번호 */}
                <div className="lottery__history-balls">
                  {draw.numbers.map(n => (
                    <span key={n} className="lottery__mini-ball"
                      style={{ background: ballColor(n), color: ballTextColor(n) }}>{n}</span>
                  ))}
                  <span className="lottery__bonus-sep">+</span>
                  <span className="lottery__mini-ball lottery__mini-ball--bonus"
                    style={{ background: ballColor(draw.bonus), color: ballTextColor(draw.bonus) }}>{draw.bonus}</span>
                </div>

                {/* 내 티켓 (구매한 경우 항상 표시) */}
                {draw.tickets.length > 0 && (
                  <div className="lottery__history-tickets">
                    {draw.tickets.map((ticket, ti) => (
                      <div key={ti} className={`lottery__history-ticket${draw.prizes[ti] > 0 ? ' lottery__history-ticket--win' : ''}`}>
                        <span className="lottery__history-ticket-no">#{ti + 1}</span>
                        {ticket.map(n => (
                          <span key={n}
                            className={`lottery__mini-ball lottery__mini-ball--sm${draw.numbers.includes(n) ? ' lottery__mini-ball--match' : ''}`}
                            style={{ background: ballColor(n), color: ballTextColor(n) }}>{n}</span>
                        ))}
                        {draw.prizes[ti] > 0 && (
                          <span className="lottery__history-ticket-prize">{formatWon(draw.prizes[ti])}</span>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
