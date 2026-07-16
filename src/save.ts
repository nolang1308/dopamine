import type { InventoryItem } from './data/items'
import type { FuturesPosition } from './apps/CoinApp/CoinApp'
import type { Employee } from './inGame/EmployeePanel'
import type { LogEntry } from './data/logs'
import type { LotteryDraw } from './inGame/lotteryEngine'

export type { LotteryDraw }

export interface SaveData {
  version: number
  slot: number
  savedAt: number          // Date.now() — UI 표시용 실제 시간
  totalGameSeconds: number
  assets: number
  accountBalance: number
  baccaratBalance: number
  diceBalance: number
  plinkoBalance: number
  darkwebBalance: number
  coinHoldings: number
  coinAvgPrice: number
  futuresPositions: FuturesPosition[]
  bond: number
  fatigue: number
  unlockedIds: string[]
  iconPositions: Record<string, { col: number; row: number }>
  inventory: InventoryItem[]
  activeItems: InventoryItem[]
  employees: Employee[]
  nextEmpId: number
  vpnOn: boolean
  pendingFine: number | null
  triggeredDays: number[]
  sleepTriggeredDays: number[]
  mailEarned: number
  employeeEarned: number
  baccaratEarned: number
  baccaratLost: number
  coinEarned: number
  coinLost: number
  diceEarned: number
  diceLost: number
  plinkoEarned: number
  plinkoLost: number
  logs: LogEntry[]
  gameOver?: boolean
  gameEvents: [number, string][]
  lotteryPending?: number[][]
  lotteryHistory?: LotteryDraw[]
}

export const SLOT_COUNT = 1
const SAVE_VERSION = 1

declare global {
  interface Window {
    electronAPI?: {
      saveGame:     (slot: number, data: SaveData) => Promise<{ ok: boolean; error?: string }>
      saveGameSync: (slot: number, data: SaveData) => { ok: boolean; error?: string }
      loadGame:     (slot: number) => Promise<{ ok: boolean; data: SaveData | null; error?: string }>
      deleteSave:   (slot: number) => Promise<{ ok: boolean; error?: string }>
    }
  }
}

function lsKey(slot: number) { return `dopamine_save_${slot}` }

export async function saveGame(slot: number, data: Omit<SaveData, 'version' | 'slot' | 'savedAt'>): Promise<void> {
  const payload: SaveData = { ...data, version: SAVE_VERSION, slot, savedAt: Date.now() }
  if (window.electronAPI) {
    await window.electronAPI.saveGame(slot, payload)
  } else {
    localStorage.setItem(lsKey(slot), JSON.stringify(payload))
  }
}

export function saveGameSync(slot: number, data: Omit<SaveData, 'version' | 'slot' | 'savedAt'>): void {
  const payload: SaveData = { ...data, version: SAVE_VERSION, slot, savedAt: Date.now() }
  if (window.electronAPI?.saveGameSync) {
    window.electronAPI.saveGameSync(slot, payload)
  } else {
    localStorage.setItem(lsKey(slot), JSON.stringify(payload))
  }
}

export async function loadGame(slot: number): Promise<SaveData | null> {
  if (window.electronAPI) {
    const result = await window.electronAPI.loadGame(slot)
    if (!result.ok || !result.data) return null
    return result.data
  } else {
    const raw = localStorage.getItem(lsKey(slot))
    if (!raw) return null
    try { return JSON.parse(raw) as SaveData } catch { return null }
  }
}

export async function deleteSave(slot: number): Promise<void> {
  if (window.electronAPI) {
    await window.electronAPI.deleteSave(slot)
  } else {
    localStorage.removeItem(lsKey(slot))
  }
}

export async function loadAllSlots(): Promise<(SaveData | null)[]> {
  return Promise.all(
    Array.from({ length: SLOT_COUNT }, (_, i) => loadGame(i + 1))
  )
}
