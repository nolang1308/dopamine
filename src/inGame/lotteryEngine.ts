export const LOTTERY_DRAW_MINUTES = [0]
export const LOTTERY_TICKET_PRICE = 1000
export const LOTTERY_PRIZE_AMOUNTS = [2_000_000_000, 60_000_000, 1_500_000, 50_000, 5_000]

export interface LotteryDraw {
  id: number        // day * 24 + hour
  timeLabel: string // "3일차 14:00"
  numbers: number[]
  bonus: number
  tickets: number[][]
  prizes: number[]
  totalWin: number
  claimed: boolean
}

export function ballColor(n: number): string {
  if (n <= 10) return '#FBC400'
  if (n <= 20) return '#69C8F2'
  if (n <= 30) return '#FF5858'
  if (n <= 40) return '#AAAAAA'
  return '#B0D840'
}

export function ballTextColor(n: number): string {
  if (n >= 11 && n <= 20) return '#1a4a6e'
  if (n >= 31 && n <= 40) return '#444'
  return '#222'
}

export function pickNumbers(count: number, exclude: number[] = []): number[] {
  const pool = Array.from({ length: 45 }, (_, i) => i + 1).filter(n => !exclude.includes(n))
  const out: number[] = []
  for (let i = 0; i < count; i++) {
    const idx = Math.floor(Math.random() * pool.length)
    out.push(pool.splice(idx, 1)[0])
  }
  return out.sort((a, b) => a - b)
}

export function calcPrize(my: number[], draw: number[], bonus: number): { rank: number; amount: number } {
  const m = my.filter(n => draw.includes(n)).length
  if (m === 6) return { rank: 1, amount: LOTTERY_PRIZE_AMOUNTS[0] }
  if (m === 5 && my.includes(bonus)) return { rank: 2, amount: LOTTERY_PRIZE_AMOUNTS[1] }
  if (m === 5) return { rank: 3, amount: LOTTERY_PRIZE_AMOUNTS[2] }
  if (m === 4) return { rank: 4, amount: LOTTERY_PRIZE_AMOUNTS[3] }
  if (m === 3) return { rank: 5, amount: LOTTERY_PRIZE_AMOUNTS[4] }
  return { rank: 0, amount: 0 }
}

export function formatWon(n: number): string {
  return n.toLocaleString('ko-KR') + '원'
}

export type LotteryPhase = 'idle' | 'mixing' | 'revealing' | 'result'

export interface LotteryAnimState {
  phase: LotteryPhase
  drawn: number[]
  bonus: number | null
  revealCount: number
}
