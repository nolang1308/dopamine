import { useState, useEffect, useRef } from 'react'
import type { EndingStats } from '../data/endings'
import type { LogEntry } from '../data/logs'
import SpacebarHint from '../components/SpacebarHint/SpacebarHint'
import './GameOverScreen.scss'

const TEXT = '딸이 이제는 내가 싫다고 한다...\n어쩌다 이렇게 된 걸까...\n다시 돌아간다면...더 잘해줄 수 있을텐데...'
const CHAR_DELAY = 70

interface Props {
  stats: EndingStats | null
  logs: LogEntry[]
  unlockedIds: string[]
  onComplete: () => void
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

export default function GameOverScreen({ stats, logs, unlockedIds, onComplete }: Props) {
  const ul = new Set(unlockedIds)
  const [displayed, setDisplayed] = useState('')
  const [visible, setVisible]     = useState(false)
  const [statsVisible, setStatsVisible] = useState(false)
  const indexRef = useRef(0)
  const doneRef  = useRef(false)

  useEffect(() => {
    const raf = requestAnimationFrame(() => setVisible(true))
    return () => cancelAnimationFrame(raf)
  }, [])

  useEffect(() => {
    if (!visible) return

    let intervalId: ReturnType<typeof setInterval>

    const startId = setTimeout(() => {
      intervalId = setInterval(() => {
        if (indexRef.current >= TEXT.length) {
          clearInterval(intervalId)
          if (!doneRef.current) {
            doneRef.current = true
            setTimeout(() => setStatsVisible(true), 800)
          }
          return
        }
        indexRef.current++
        setDisplayed(TEXT.slice(0, indexRef.current))
      }, CHAR_DELAY)
    }, 600)

    return () => {
      clearTimeout(startId)
      clearInterval(intervalId)
    }
  }, [visible])

  return (
    <div className={`game-over-screen${visible ? ' game-over-screen--visible' : ''}`}>
      <p className="game-over-screen__text">{displayed}</p>

      {stats && (
        <div className={`game-over-screen__stats${statsVisible ? ' game-over-screen__stats--visible' : ''}`}>
          <div className="game-over-screen__stats-title">수익 분석</div>
          <div className="game-over-screen__stats-grid">
            <div className="game-over-screen__stat-row">
              <span className="game-over-screen__stat-label">메일로 번 돈</span>
              <span className="game-over-screen__stat-value game-over-screen__stat-value--earn">{fmt(stats.mailEarned)}</span>
            </div>
            <div className="game-over-screen__stat-row">
              <span className="game-over-screen__stat-label">직원이 벌어준 돈</span>
              <span className="game-over-screen__stat-value game-over-screen__stat-value--earn">{fmt(stats.employeeEarned)}</span>
            </div>
            {ul.has('Baccarat') && <>
              <div className="game-over-screen__stat-row">
                <span className="game-over-screen__stat-label">바카라로 번 돈</span>
                <span className="game-over-screen__stat-value game-over-screen__stat-value--earn">{fmt(stats.baccaratEarned)}</span>
              </div>
              <div className="game-over-screen__stat-row">
                <span className="game-over-screen__stat-label">바카라에 잃은 돈</span>
                <span className="game-over-screen__stat-value game-over-screen__stat-value--loss">-{fmt(stats.baccaratLost)}</span>
              </div>
            </>}
            {ul.has('coin') && <>
              <div className="game-over-screen__stat-row">
                <span className="game-over-screen__stat-label">코인으로 번 돈</span>
                <span className="game-over-screen__stat-value game-over-screen__stat-value--earn">{fmt(stats.coinEarned)}</span>
              </div>
              <div className="game-over-screen__stat-row">
                <span className="game-over-screen__stat-label">코인으로 잃은 돈</span>
                <span className="game-over-screen__stat-value game-over-screen__stat-value--loss">-{fmt(stats.coinLost)}</span>
              </div>
            </>}
            {ul.has('dice') && <>
              <div className="game-over-screen__stat-row">
                <span className="game-over-screen__stat-label">다이스로 번 돈</span>
                <span className="game-over-screen__stat-value game-over-screen__stat-value--earn">{fmt(stats.diceEarned)}</span>
              </div>
              <div className="game-over-screen__stat-row">
                <span className="game-over-screen__stat-label">다이스에 잃은 돈</span>
                <span className="game-over-screen__stat-value game-over-screen__stat-value--loss">-{fmt(stats.diceLost)}</span>
              </div>
            </>}
            {ul.has('plinko') && <>
              <div className="game-over-screen__stat-row">
                <span className="game-over-screen__stat-label">플링코로 번 돈</span>
                <span className="game-over-screen__stat-value game-over-screen__stat-value--earn">{fmt(stats.plinkoEarned)}</span>
              </div>
              <div className="game-over-screen__stat-row">
                <span className="game-over-screen__stat-label">플링코에 잃은 돈</span>
                <span className="game-over-screen__stat-value game-over-screen__stat-value--loss">-{fmt(stats.plinkoLost)}</span>
              </div>
            </>}
          </div>
        </div>
      )}

      {logs.length > 0 && (
        <div className={`game-over-screen__log${statsVisible ? ' game-over-screen__log--visible' : ''}`}>
          <div className="game-over-screen__log-title">자산 기록</div>
          <div className="game-over-screen__log-list">
            {logs.map((entry, i) => {
              const { label, amount, positive } = formatLogEntry(entry)
              return (
                <div key={i} className="game-over-screen__log-row">
                  <span className="game-over-screen__log-label">{label}</span>
                  <span className={`game-over-screen__log-amount${positive === true ? ' game-over-screen__log-amount--earn' : positive === false ? ' game-over-screen__log-amount--loss' : ''}`}>
                    {amount}
                  </span>
                </div>
              )
            })}
          </div>
        </div>
      )}

      <div className={`game-over-screen__hint${statsVisible ? ' game-over-screen__hint--visible' : ''}`}>
        <SpacebarHint onComplete={onComplete} light />
      </div>
    </div>
  )
}
