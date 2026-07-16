import { useState, useEffect } from 'react'
import type { EndingDef, EndingStats } from '../data/endings'
import type { LogEntry } from '../data/logs'
import SpacebarHint from '../components/SpacebarHint/SpacebarHint'
import './EndingPage.scss'

interface Props {
  ending: EndingDef
  stats: EndingStats | null
  logs: LogEntry[]
  unlockedIds: string[]
  onBackToTitle: () => void
}

function fmt(n: number) {
  return `₩${Math.round(n).toLocaleString()}`
}

function pad2(n: number) { return String(n).padStart(2, '0') }

function formatLogEntry(entry: LogEntry): { label: string; amount: string; positive: boolean | null } {
  if (entry.kind === 'mail') {
    return {
      label: `${entry.day}일차 ${pad2(entry.hour)}:${pad2(entry.minute)} | 메일 | ${entry.fileName} → ${entry.targetEmail}`,
      amount: `+${fmt(entry.reward)}`,
      positive: true,
    }
  }
  if (entry.kind === 'baccarat') {
    const winnerLabel = entry.winner === 'player' ? '플레이어' : entry.winner === 'banker' ? '뱅커' : '타이'
    return {
      label: `${entry.day}일차 ${pad2(entry.hour)}:${pad2(entry.minute)} | 바카라 | 베팅 ${fmt(entry.totalBet)} → ${winnerLabel} 승`,
      amount: entry.net >= 0 ? `+${fmt(entry.net)}` : `-${fmt(Math.abs(entry.net))}`,
      positive: entry.net >= 0,
    }
  }
  if (entry.kind === 'dice') {
    return {
      label: `${entry.day}일차 ${pad2(entry.hour)}:${pad2(entry.minute)} | 다이스 | 합계 ${entry.sum} (${entry.die1}+${entry.die2}) | 베팅 ${fmt(entry.betAmount)}`,
      amount: entry.net >= 0 ? `+${fmt(entry.net)}` : `-${fmt(Math.abs(entry.net))}`,
      positive: entry.net >= 0,
    }
  }
  if (entry.kind === 'plinko') {
    return {
      label: `${entry.day}일차 ${pad2(entry.hour)}:${pad2(entry.minute)} | 플링코 | ${entry.multiplier}x | 베팅 ${fmt(entry.betAmount)}`,
      amount: entry.net >= 0 ? `+${fmt(entry.net)}` : `-${fmt(Math.abs(entry.net))}`,
      positive: entry.net >= 0,
    }
  }
  // coin
  const actionLabel: Record<string, string> = {
    '매수': '코인 매수',
    '매도': '코인 매도',
    '선물_롱_오픈': '선물 롱 오픈',
    '선물_숏_오픈': '선물 숏 오픈',
    '선물_청산': '선물 청산',
    '선물_강제청산': '선물 강제청산',
  }
  const label = `${entry.day}일차 ${pad2(entry.hour)}:${pad2(entry.minute)} | ${actionLabel[entry.action] ?? entry.action}`
    + (entry.leverage ? ` x${entry.leverage}` : '')
    + (entry.price && (entry.action === '매수' || entry.action === '매도') ? ` @ ${fmt(entry.price)}` : '')

  if (entry.action === '매수' || entry.action === '선물_롱_오픈' || entry.action === '선물_숏_오픈') {
    return { label, amount: `-${fmt(entry.krwAmount)}`, positive: null }
  }
  const pnl = entry.pnl ?? 0
  return {
    label,
    amount: pnl >= 0 ? `+${fmt(pnl)}` : `-${fmt(Math.abs(pnl))}`,
    positive: pnl >= 0,
  }
}

export default function EndingPage({ ending, stats, logs, unlockedIds, onBackToTitle }: Props) {
  const ul = new Set(unlockedIds)
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    const raf = requestAnimationFrame(() => setVisible(true))
    return () => cancelAnimationFrame(raf)
  }, [])

  return (
    <div className={`ending-page${visible ? ' ending-page--visible' : ''}`}>
      <div className="ending-page__content">
        {ending.image
          ? <img className="ending-page__image" src={ending.image} alt="" draggable={false} />
          : <div className="ending-page__image-placeholder" />
        }
        <h1 className="ending-page__title">{ending.title}</h1>
        <p className="ending-page__desc">{ending.desc}</p>

        {stats && (
          <div className="ending-page__stats">
            <div className="ending-page__stats-title">수익 분석</div>
            <div className="ending-page__stats-grid">
              <div className="ending-page__stat-row ending-page__stat-row--earn">
                <span className="ending-page__stat-label">메일로 번 돈</span>
                <span className="ending-page__stat-value">{fmt(stats.mailEarned)}</span>
              </div>
              <div className="ending-page__stat-row ending-page__stat-row--earn">
                <span className="ending-page__stat-label">직원이 벌어준 돈</span>
                <span className="ending-page__stat-value">{fmt(stats.employeeEarned)}</span>
              </div>
              {ul.has('Baccarat') && <>
                <div className="ending-page__stat-row ending-page__stat-row--earn">
                  <span className="ending-page__stat-label">바카라로 번 돈</span>
                  <span className="ending-page__stat-value">{fmt(stats.baccaratEarned)}</span>
                </div>
                <div className="ending-page__stat-row ending-page__stat-row--loss">
                  <span className="ending-page__stat-label">바카라에 잃은 돈</span>
                  <span className="ending-page__stat-value">-{fmt(stats.baccaratLost)}</span>
                </div>
              </>}
              {ul.has('coin') && <>
                <div className="ending-page__stat-row ending-page__stat-row--earn">
                  <span className="ending-page__stat-label">코인으로 번 돈</span>
                  <span className="ending-page__stat-value">{fmt(stats.coinEarned)}</span>
                </div>
                <div className="ending-page__stat-row ending-page__stat-row--loss">
                  <span className="ending-page__stat-label">코인으로 잃은 돈</span>
                  <span className="ending-page__stat-value">-{fmt(stats.coinLost)}</span>
                </div>
              </>}
              {ul.has('dice') && <>
                <div className="ending-page__stat-row ending-page__stat-row--earn">
                  <span className="ending-page__stat-label">다이스로 번 돈</span>
                  <span className="ending-page__stat-value">{fmt(stats.diceEarned)}</span>
                </div>
                <div className="ending-page__stat-row ending-page__stat-row--loss">
                  <span className="ending-page__stat-label">다이스에 잃은 돈</span>
                  <span className="ending-page__stat-value">-{fmt(stats.diceLost)}</span>
                </div>
              </>}
              {ul.has('plinko') && <>
                <div className="ending-page__stat-row ending-page__stat-row--earn">
                  <span className="ending-page__stat-label">플링코로 번 돈</span>
                  <span className="ending-page__stat-value">{fmt(stats.plinkoEarned)}</span>
                </div>
                <div className="ending-page__stat-row ending-page__stat-row--loss">
                  <span className="ending-page__stat-label">플링코에 잃은 돈</span>
                  <span className="ending-page__stat-value">-{fmt(stats.plinkoLost)}</span>
                </div>
              </>}
            </div>
          </div>
        )}

        {logs.length > 0 && (
          <div className="ending-page__log">
            <div className="ending-page__log-title">자산 기록</div>
            <div className="ending-page__log-list">
              {logs.map((entry, i) => {
                const { label, amount, positive } = formatLogEntry(entry)
                return (
                  <div key={i} className="ending-page__log-row">
                    <span className="ending-page__log-label">{label}</span>
                    <span className={`ending-page__log-amount${positive === true ? ' ending-page__log-amount--earn' : positive === false ? ' ending-page__log-amount--loss' : ''}`}>
                      {amount}
                    </span>
                  </div>
                )
              })}
            </div>
          </div>
        )}

        <SpacebarHint onComplete={onBackToTitle} />
      </div>
    </div>
  )
}
