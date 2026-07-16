export type LogKind = 'mail' | 'baccarat' | 'coin' | 'dice' | 'plinko'

interface LogBase {
  kind: LogKind
  day: number
  hour: number
  minute: number
}

export interface MailLog extends LogBase {
  kind: 'mail'
  fileName: string
  targetEmail: string
  reward: number
}

export interface BaccaratLog extends LogBase {
  kind: 'baccarat'
  bets: { player: number; banker: number; tie: number }
  winner: 'player' | 'banker' | 'tie'
  pay: number
  totalBet: number
  net: number
}

export type CoinAction =
  | '매수'
  | '매도'
  | '선물_롱_오픈'
  | '선물_숏_오픈'
  | '선물_청산'
  | '선물_강제청산'

export interface CoinLog extends LogBase {
  kind: 'coin'
  action: CoinAction
  coinAmount?: number
  price?: number
  krwAmount: number
  leverage?: number
  pnl?: number
}

export interface DiceLog extends LogBase {
  kind: 'dice'
  die1: number
  die2: number
  sum: number
  betType: string
  betAmount: number
  net: number
}

export interface PlinkoLog extends LogBase {
  kind: 'plinko'
  slot: number
  multiplier: number
  betAmount: number
  net: number
}

export type LogEntry = MailLog | BaccaratLog | CoinLog | DiceLog | PlinkoLog
