import {useCallback, useEffect, useRef, useState, type PointerEvent as ReactPointerEvent} from 'react'
import './InGame.scss'
import Header from './Header'
import {time} from '../time'
import {gameEvents, restoreGameEvents} from '../events'
import DesktopIcon from '../components/DesktopIcon/DesktopIcon'
import BrowserWindow from '../components/BrowserWindow/BrowserWindow'
import EventModal from './EventModal'
import BondBar from './BondBar'
import MailApp from '../apps/MailApp/MailApp'
import FinderApp from '../apps/FinderApp/FinderApp'
import CoinApp, {type FuturesPosition} from '../apps/CoinApp/CoinApp'
import BaccaratApp from '../apps/BaccaratApp/BaccaratApp'
import DiceApp from '../apps/DiceApp/DiceApp'
import PlinkoApp from '../apps/PlinkoApp/PlinkoApp'
import { baccaratEngine } from '../apps/BaccaratApp/baccaratEngine'
import CalendarApp from '../apps/CalendarApp/CalendarApp'
import DayOverlay from './DayOverlay'
import PhoneCall from './PhoneCall'
import MailQuestBar from './MailQuestBar'
import { pickRandomQuest, type MailQuest } from './mailQuest'
import EmployeePanel, { EMPLOYEE_HIRE_COST, UPGRADE_TIERS, calcTotalPayoutPerMin, type Employee } from './EmployeePanel'
import BrowserApp from '../apps/BrowserApp/BrowserApp'
import LotteryApp from './LotteryApp'
import VpnWidget from './VpnWidget'
import FatigueBar from './FatigueBar'
import FatigueBlur from './FatigueBlur'
import { clampFatigue } from './fatigue'
import CyberFineModal from './CyberFineModal'
import PendingFinePrompt from './PendingFinePrompt'
import InventoryPanel, { type InventoryItem } from './InventoryPanel'
import FavoritesPanel from './FavoritesPanel'
import ItemUseAnimation from './ItemUseAnimation'
import ItemReturnAnimation from './ItemReturnAnimation'
import TypewriterNotice from './TypewriterNotice'
import UnlockPrompt from './UnlockPrompt'
import EmployeePrompt from './EmployeePrompt'
import { saveGame, saveGameSync, type SaveData } from '../save'
import { LAST_DAY, resolveEnding, type EndingStats } from '../data/endings'
import {
  LOTTERY_DRAW_MINUTES, pickNumbers as lotteryPick, calcPrize as lotteryCalcPrize,
  type LotteryDraw, type LotteryAnimState,
} from './lotteryEngine'
import type { LogEntry } from '../data/logs'
import type { BetResult } from '../apps/BaccaratApp/baccaratEngine'


import coinIcon from '../ImageAssets/coin_icon.png'
import folderIcon from '../ImageAssets/folder_icon.png'
import mailIcon from '../ImageAssets/mail_icon.png'
import baccaratIcon from '../ImageAssets/game_chip.png'
import calendarIcon from '../ImageAssets/calandar_icon.png'
import internetIcon from '../ImageAssets/internet_icon.png'
import desktopBg from '../ImageAssets/background.png'
import diceIcon from '../ImageAssets/dice_icon.png'
import plinkoIcon from '../ImageAssets/game_chip.png'
import lotteryIcon from '../ImageAssets/game_chip.png'

const CELL_W = 110
const CELL_H = 120
const GRID_PAD = 16
const DRAG_THRESHOLD = 5

interface IconDef {
    id: string
    imageUrl: string
    name: string
    url: string
    tooltip?: string
    unlockCost?: number
}

interface OpenWindow {
    id: string
    offsetIndex: number
}

interface IconPos { col: number; row: number }

interface DragState {
    leadId: string
    ids: string[]
    mouseX: number
    mouseY: number
    grabOffsetX: number
    grabOffsetY: number
    startPositions: Record<string, IconPos>
}

const ICONS: IconDef[] = [
    { id: 'calendar', imageUrl: calendarIcon, name: '달력',    url: 'dopamine://calendar', tooltip: '달력입니다.\n날짜와 이번 달의 일정을 확인하세요.' },
    { id: 'finder',   imageUrl: folderIcon,   name: '파인더',  url: '파인더',              tooltip: '파일 탐색기 입니다.\n폴더와 파일을 관리해요.' },
    { id: 'mail',     imageUrl: mailIcon,     name: '메일',    url: 'dopamine://mail',     tooltip: '이메일을 보낼 수 있습니다.\n파일을 첨부하여 돈을 벌 수 있습니다.' },
    { id: 'browser',  imageUrl: internetIcon, name: '브라우저', url: 'dopamine://browser',  tooltip: '다크웹 브라우저입니다.\n어둠의 세계에서 위험한 물건들을 거래하니 조심하세요.' ,unlockCost: 100000},
    { id: 'coin',     imageUrl: coinIcon,     name: '코인',    url: 'dopamine://coin',     tooltip: '코인에 자산을 투자합니다.\n일반거래 또는 선물거래로 부자가 될 수 있어요.',      unlockCost: 500000  },
    { id: 'dice',     imageUrl: diceIcon,     name: '다이스',    url: 'dopamine://dice',     tooltip: '주사위를 굴려 숫자에 베팅합니다..\n2개의 주사위를 굴려 숫자에 베팅하고, 돈을 벌 수 있어요.',      unlockCost: 500000  },
    // { id: 'plinko',   imageUrl: plinkoIcon,   name: '플링코',  url: 'dopamine://plinko',  tooltip: '공을 떨어뜨려 배율 슬롯에 맞추세요.\n운에 따라 최대 50배의 수익을 얻을 수 있어요.',     unlockCost: 500000  },
    { id: 'Baccarat', imageUrl: baccaratIcon, name: ' 바카라', url: 'dopamine://baccarat', tooltip: '바카라 게임으로 돈을 벌 수 있습니다.\n플레이어 또는 뱅커에 베팅하고 일확천금을 노리세요.', unlockCost: 1000000 },
    { id: 'lottery',  imageUrl: lotteryIcon,  name: '복권',   url: 'dopamine://lottery',  tooltip: '복권을 구매해 행운을 시험해보세요.\n당첨되면 큰 금액을 얻을 수 있습니다.',             unlockCost: 200000  },
]

const DESKTOP_ICONS = ICONS.filter(i => !i.unlockCost)
const FAVORITE_ICONS = ICONS.filter(i => i.unlockCost)

const WINDOW_META: Record<string, { name: string; url: string }> = {
    ...Object.fromEntries(ICONS.map(i => [i.id, { name: i.name, url: i.url }])),
    calendar: { name: '달력', url: 'dopamine://calendar' },
}

function bringToFront(prev: OpenWindow[], id: string): OpenWindow[] {
    const target = prev.find((w) => w.id === id)!
    return [...prev.filter((w) => w.id !== id), target]
}

interface InGameProps {
    slot: number
    initialSave: SaveData | null
    onEnding: (endingId: string, stats: EndingStats, logs: LogEntry[], unlockedIds: string[]) => void
    onGameOver: (stats: EndingStats, logs: LogEntry[], unlockedIds: string[]) => void
}

function InGame({ slot, initialSave, onEnding, onGameOver }: InGameProps) {
    const [openWindows, setOpenWindows] = useState<OpenWindow[]>([])
    const [employees, setEmployees]     = useState<Employee[]>([])
    const employeesRef   = useRef<Employee[]>([])
    const nextEmpIdRef   = useRef(0)
    const lastPayoutRef  = useRef<number | null>(null)

    const [payoutTick, setPayoutTick] = useState(0)

    const [unlockedIds, setUnlockedIds] = useState<Set<string>>(
        () => new Set(ICONS.filter(i => !i.unlockCost).map(i => i.id))
    )
    const [assets, setAssets] = useState(999999999999999)
    const [accountBalance, setAccountBalance] = useState(0)
    const [baccaratBalance, setBaccaratBalance] = useState(0)
    const [diceBalance, setDiceBalance]         = useState(0)
    const [plinkoBalance, setPlinkoBalance]     = useState(0)
    const [darkwebBalance, setDarkwebBalance]   = useState(0)
    const [inventory, setInventory]             = useState<InventoryItem[]>([])
    const [usingItem, setUsingItem]             = useState<InventoryItem | null>(null)
    const [activeItems, setActiveItems]         = useState<InventoryItem[]>([])
    const [flyTarget, setFlyTarget]             = useState({ x: 0, y: 0 })
    const [confirmRevertItem, setConfirmRevertItem] = useState<InventoryItem | null>(null)
    const [returningItem, setReturningItem]         = useState<InventoryItem | null>(null)
    function addNotice(text: string) { openPrompt({ kind: 'notice', text }) }
    const activeItemSlotRef  = useRef<HTMLDivElement | null>(null)
    const activeItemsRef     = useRef<InventoryItem[]>([])
    const returningItemRef   = useRef<InventoryItem | null>(null)
    useEffect(() => { activeItemsRef.current = activeItems }, [activeItems])
    const [coinHoldings, setCoinHoldings] = useState(0)
    const [coinAvgPrice, setCoinAvgPrice] = useState(0)
    const [futuresPositions, setFuturesPositions] = useState<FuturesPosition[]>([])

    // 딸과의 유대감 (0–100), 게임 종료 시 최종 점수로 사용
    const [bond, setBond] = useState(50)
    const [fatigue, setFatigue] = useState(0)
    const [sleepModal, setSleepModal] = useState(false)
    const [sleepFadeActive, setSleepFadeActive] = useState(false)
    const [sleepFadeDark, setSleepFadeDark] = useState(false)
    const sleepTriggeredDaysRef = useRef(new Set<number>())
    const fatigueStartGsRef     = useRef<number | null>(null)  // 오전 6시의 totalGameSeconds

    const endingTriggeredRef = useRef(false)

    const [vpnOn, setVpnOn] = useState(false)
    const [fineModal, setFineModal]         = useState<{ amount: number; gameTime: string } | null>(null)
    const [fineModalVisible, setFineModalVisible] = useState(false)
    const [pendingFine, setPendingFine]     = useState<number | null>(null)
    type PromptData =
        | { kind: 'notice'; text: string }
        | { kind: 'unlock'; icon: IconDef }
        | { kind: 'fine'; amount: number }
        | { kind: 'hire' }
        | { kind: 'upgrade'; emp: Employee }
    const [activePrompt, setActivePrompt] = useState<{ data: PromptData; key: number } | null>(null)
    const [promptVisible, setPromptVisible] = useState(false)
    const promptKeyRef = useRef(0)
    const pendingPromptRef = useRef<PromptData | null>(null)
    const promptTransRef = useRef<ReturnType<typeof setTimeout> | null>(null)
    const PROMPT_FADE_MS = 220

    function openPrompt(data: PromptData) {
        if (promptTransRef.current) { clearTimeout(promptTransRef.current); promptTransRef.current = null }
        if (promptVisible) {
            pendingPromptRef.current = data
            setPromptVisible(false)
            promptTransRef.current = setTimeout(() => {
                promptTransRef.current = null
                const next = pendingPromptRef.current
                pendingPromptRef.current = null
                if (next) {
                    setActivePrompt({ data: next, key: ++promptKeyRef.current })
                    requestAnimationFrame(() => setPromptVisible(true))
                }
            }, PROMPT_FADE_MS)
        } else {
            setActivePrompt({ data, key: ++promptKeyRef.current })
            requestAnimationFrame(() => setPromptVisible(true))
        }
    }
    function closePrompt() { setPromptVisible(false); setActivePrompt(null) }
    const fineActiveRef = useRef(false)
    const vpnOnRef = useRef(false)
    const openWindowsRef = useRef<OpenWindow[]>([])
    const assetsRef = useRef(assets)

    // ── 복권 ──────────────────────────────────────────────────────────
    const [lotteryPending, setLotteryPending] = useState<number[][]>([])
    const [lotteryHistory, setLotteryHistory] = useState<LotteryDraw[]>([])
    const [lotteryAnim, setLotteryAnim] = useState<LotteryAnimState>(
        { phase: 'idle', drawn: [], bonus: null, revealCount: 0 }
    )
    const lotteryPendingRef  = useRef<number[][]>([])
    const lotteryHistoryRef  = useRef<LotteryDraw[]>([])
    const lotteryDrawHourRef = useRef(-1)
    const lotteryTimersRef   = useRef<ReturnType<typeof setTimeout>[]>([])
    useEffect(() => { lotteryPendingRef.current = lotteryPending }, [lotteryPending])
    useEffect(() => { lotteryHistoryRef.current = lotteryHistory }, [lotteryHistory])
    const [saveLoaded, setSaveLoaded] = useState(false)

    // 이벤트 모달
    const [eventModal, setEventModal] = useState<{ event: string; cost: number } | null>(null)
    const triggeredDaysRef = useRef(new Set<number>())

    // 메일 퀘스트
    const [mailQuest, setMailQuest]               = useState<MailQuest | null>(null)
    const [mailQuestVisible, setMailQuestVisible] = useState(false)
    const [mailQuestDone, setMailQuestDone]       = useState(false)
    const mailOpenRef      = useRef(false)
    const questTimerRef    = useRef<ReturnType<typeof setTimeout> | null>(null)

    const startNextQuest = useCallback(() => {
        if (!mailOpenRef.current) return
        // 중복 호출 방지: 이미 전환 중이면 무시
        if (questTimerRef.current !== null) return

        setMailQuestVisible(false)
        questTimerRef.current = setTimeout(() => {
            questTimerRef.current = null
            if (!mailOpenRef.current) return
            setMailQuestDone(false)
            setMailQuest(pickRandomQuest())
            requestAnimationFrame(() => setMailQuestVisible(true))
        }, 420)
    }, [])

    // 아이콘 그리드 위치
    const [iconPositions, setIconPositions] = useState<Record<string, IconPos>>(() =>
        (() => {
            const desktopH = window.innerHeight - 64
            const desktopW = window.innerWidth
            const bottomRow = Math.max(0, Math.floor((desktopH - GRID_PAD) / CELL_H) - 1)
            const maxCols   = Math.floor((desktopW - GRID_PAD) / CELL_W)
            const startCol  = Math.max(0, Math.floor((maxCols - DESKTOP_ICONS.length) / 2))
            return Object.fromEntries(DESKTOP_ICONS.map((icon, i) => [icon.id, { col: startCol + i, row: bottomRow }]))
        })()
    )
    const [drag, setDrag] = useState<DragState | null>(null)
    const [selectedIds, setSelectedIds] = useState<string[]>([])
    const [rubberBand, setRubberBand] = useState<{ x1: number; y1: number; x2: number; y2: number } | null>(null)

    const dragRef = useRef<DragState | null>(null)
    const pendingRef = useRef<{ id: string; startX: number; startY: number; grabOffsetX: number; grabOffsetY: number } | null>(null)
    const selectedIdsRef = useRef<string[]>([])
    const iconPositionsRef = useRef(iconPositions)
    const rubberBandPendingRef = useRef<{ x: number; y: number } | null>(null)
    const rubberBandRef = useRef<{ x1: number; y1: number; x2: number; y2: number } | null>(null)
    const desktopRef = useRef<HTMLDivElement>(null)

    useEffect(() => { iconPositionsRef.current = iconPositions }, [iconPositions])
    useEffect(() => { openWindowsRef.current = openWindows }, [openWindows])
    useEffect(() => { assetsRef.current = assets }, [assets])

    function triggerFine() {
        if (fineActiveRef.current) return
        fineActiveRef.current = true
        setTimeout(() => {
            const amount = Math.max(300000, Math.round(assetsRef.current * 0.5))
            const t = time.get()
            const gameTime = `${t.day}일차 ${String(t.hour).padStart(2, '0')}:${String(t.minute).padStart(2, '0')}`
            setFineModal({ amount, gameTime })
            requestAnimationFrame(() => setFineModalVisible(true))
        }, 5000)
    }

    function closeFineModal() {
        setFineModalVisible(false)
        setTimeout(() => { setFineModal(null); fineActiveRef.current = false }, 500)
    }

    useEffect(() => {
        const prev = vpnOnRef.current
        vpnOnRef.current = vpnOn
        if (prev && !vpnOn && openWindowsRef.current.some(w => w.id === 'browser')) {
            triggerFine()
        }
    }, [vpnOn])

    const statsRef = useRef<EndingStats>({ mailEarned: 0, employeeEarned: 0, baccaratEarned: 0, baccaratLost: 0, coinEarned: 0, coinLost: 0, diceEarned: 0, diceLost: 0, plinkoEarned: 0, plinkoLost: 0 })
    const logsRef  = useRef<LogEntry[]>([])

    // 평단 계산을 위해 최신 값을 ref로 동기화
    const holdingsRef = useRef(0)
    const avgPriceRef = useRef(0)
    const futuresPositionsRef = useRef<FuturesPosition[]>([])
    useEffect(() => { holdingsRef.current = coinHoldings }, [coinHoldings])
    useEffect(() => { avgPriceRef.current = coinAvgPrice }, [coinAvgPrice])
    useEffect(() => { futuresPositionsRef.current = futuresPositions }, [futuresPositions])

    const handleDeposit = useCallback((amount: number) => {
        setAssets(prev => prev - amount)
        setAccountBalance(prev => prev + amount)
    }, [])

    const handleWithdraw = useCallback((amount: number) => {
        setAccountBalance(prev => prev - amount)
        setAssets(prev => prev + amount)
    }, [])

    const handleBaccaratDeposit = useCallback((amount: number) => {
        setAssets(prev => prev - amount)
        setBaccaratBalance(prev => prev + amount)
    }, [])

    const handleBaccaratWithdraw = useCallback((amount: number) => {
        setBaccaratBalance(prev => prev - amount)
        setAssets(prev => prev + amount)
    }, [])

    const handleBaccaratUpdate = useCallback((amount: number) => {
        setBaccaratBalance(prev => prev + amount)
    }, [])

    const handleDiceDeposit = useCallback((amount: number) => {
        setAssets(prev => prev - amount)
        setDiceBalance(prev => prev + amount)
    }, [])

    const handleDiceWithdraw = useCallback((amount: number) => {
        setDiceBalance(prev => prev - amount)
        setAssets(prev => prev + amount)
    }, [])

    const handlePlinkoDeposit = useCallback((amount: number) => {
        setAssets(prev => prev - amount)
        setPlinkoBalance(prev => prev + amount)
    }, [])

    const handlePlinkoWithdraw = useCallback((amount: number) => {
        setPlinkoBalance(prev => prev - amount)
        setAssets(prev => prev + amount)
    }, [])

    const handlePlinkoResult = useCallback((result: { slot: number; multiplier: number; betAmount: number; net: number }) => {
        setPlinkoBalance(prev => prev + result.net)
        if (result.net > 0) statsRef.current.plinkoEarned += result.net
        else if (result.net < 0) statsRef.current.plinkoLost += Math.abs(result.net)
        const t = time.get()
        logsRef.current.push({
            kind: 'plinko',
            day: t.day, hour: t.hour, minute: t.minute,
            slot: result.slot, multiplier: result.multiplier,
            betAmount: result.betAmount, net: result.net,
        })
    }, [])

    const handleDiceResult = useCallback((result: { die1: number; die2: number; sum: number; betType: string; betAmount: number; net: number }) => {
        setDiceBalance(prev => prev + result.net)
        if (result.net > 0) statsRef.current.diceEarned += result.net
        else if (result.net < 0) statsRef.current.diceLost += Math.abs(result.net)
        const t = time.get()
        logsRef.current.push({
            kind: 'dice',
            day: t.day, hour: t.hour, minute: t.minute,
            die1: result.die1, die2: result.die2, sum: result.sum,
            betType: result.betType, betAmount: result.betAmount, net: result.net,
        })
    }, [])

    // 딸 전화 알림
    const [phoneCallVisible, setPhoneCallVisible] = useState(false)
    const phoneCallVisibleRef = useRef(false)
    phoneCallVisibleRef.current = phoneCallVisible
    const lastCallRef = useRef<number | null>(null)

    useEffect(() => {
        const CALL_INTERVAL  = 20000 // 이후 전화 간격 (게임 초)
        const FIRST_CALL_DELAY = 600 // 첫 전화까지 대기 (게임 10분 = 600 게임초)

        const unsub = time.subscribe(() => {
            if (phoneCallVisibleRef.current) return
            const t  = time.get()
            const gs = t.totalGameSeconds

            // 첫 틱: 게임 시작 기준점 설정 (첫 전화가 FIRST_CALL_DELAY 후 오도록)
            if (lastCallRef.current === null) {
                lastCallRef.current = gs - CALL_INTERVAL + FIRST_CALL_DELAY
                return
            }

            // 시간 제한: 오전 9시 ~ 오후 6시에만 전화 가능
            if (t.hour < 9 || t.hour >= 18) return

            if (gs - lastCallRef.current >= CALL_INTERVAL) {
                lastCallRef.current = gs
                setPhoneCallVisible(true)
            }
        })
        return () => { unsub() }
    }, [])

    const baccaratBalanceRef = useRef(baccaratBalance)
    useEffect(() => { baccaratBalanceRef.current = baccaratBalance }, [baccaratBalance])

    const handleBuyCoin = useCallback((coinAmount: number, krwCost: number) => {
        const oldHoldings = holdingsRef.current
        const oldAvg = avgPriceRef.current
        const newHoldings = oldHoldings + coinAmount
        const newAvg = oldHoldings === 0
            ? krwCost / coinAmount
            : (oldAvg * oldHoldings + krwCost) / newHoldings

        setAccountBalance(prev => prev - krwCost)
        setCoinHoldings(newHoldings)
        setCoinAvgPrice(newAvg)

        const t = time.get()
        logsRef.current.push({
            kind: 'coin', action: '매수',
            day: t.day, hour: t.hour, minute: t.minute,
            coinAmount, price: coinAmount > 0 ? krwCost / coinAmount : 0,
            krwAmount: krwCost,
        })
    }, [])

    const handleSellCoin = useCallback((coinAmount: number, krwGain: number) => {
        const pnl = krwGain - coinAmount * avgPriceRef.current
        if (pnl > 0) statsRef.current.coinEarned += pnl
        else if (pnl < 0) statsRef.current.coinLost += Math.abs(pnl)
        setCoinHoldings(prev => {
            const next = prev - coinAmount
            if (next <= 0) setCoinAvgPrice(0)
            return Math.max(0, next)
        })
        setAccountBalance(prev => prev + krwGain)

        const t = time.get()
        logsRef.current.push({
            kind: 'coin', action: '매도',
            day: t.day, hour: t.hour, minute: t.minute,
            coinAmount, price: coinAmount > 0 ? krwGain / coinAmount : 0,
            krwAmount: krwGain, pnl,
        })
    }, [])

    const handleOpenFutures = useCallback((pos: Omit<FuturesPosition, 'id'>) => {
        const id = `${Date.now()}-${Math.random().toString(36).slice(2)}`
        setAccountBalance(prev => prev - pos.margin)
        setFuturesPositions(prev => [...prev, {...pos, id}])

        const t = time.get()
        logsRef.current.push({
            kind: 'coin',
            action: pos.direction === 'long' ? '선물_롱_오픈' : '선물_숏_오픈',
            day: t.day, hour: t.hour, minute: t.minute,
            krwAmount: pos.margin,
            price: pos.entryPrice,
            leverage: pos.leverage,
        })
    }, [])

    const handleCloseFutures = useCallback((id: string, returnAmount: number) => {
        const pos = futuresPositionsRef.current.find(p => p.id === id)
        if (pos) {
            const pnl = returnAmount - pos.margin
            if (pnl > 0) statsRef.current.coinEarned += pnl
            else if (pnl < 0) statsRef.current.coinLost += Math.abs(pnl)

            const t = time.get()
            logsRef.current.push({
                kind: 'coin', action: '선물_청산',
                day: t.day, hour: t.hour, minute: t.minute,
                krwAmount: returnAmount,
                pnl: returnAmount - pos.margin,
            })
        }
        setFuturesPositions(prev => prev.filter(p => p.id !== id))
        setAccountBalance(prev => prev + returnAmount)
    }, [])

    const handleLiquidateFutures = useCallback((id: string) => {
        const pos = futuresPositionsRef.current.find(p => p.id === id)
        if (pos) {
            statsRef.current.coinLost += pos.margin
            const t = time.get()
            logsRef.current.push({
                kind: 'coin', action: '선물_강제청산',
                day: t.day, hour: t.hour, minute: t.minute,
                krwAmount: pos.margin,
                pnl: -pos.margin,
            })
        }
        setFuturesPositions(prev => prev.filter(p => p.id !== id))
    }, [])

    useEffect(() => { employeesRef.current = employees }, [employees])

    // ── 세이브 불러오기 (슬롯 선택 화면에서 이미 로드된 데이터 사용) ──
    useEffect(() => {
        const save = initialSave
        if (save) {
            time.jumpTo(save.totalGameSeconds)
            setAssets(save.assets)
            setAccountBalance(save.accountBalance)
            setBaccaratBalance(save.baccaratBalance)
            setDiceBalance(save.diceBalance ?? 0)
            setPlinkoBalance(save.plinkoBalance ?? 0)
            setDarkwebBalance(save.darkwebBalance)
            setCoinHoldings(save.coinHoldings)
            setCoinAvgPrice(save.coinAvgPrice)
            setFuturesPositions(save.futuresPositions)
            setBond(save.bond)
            setFatigue(save.fatigue)
            setUnlockedIds(new Set(save.unlockedIds))
            setIconPositions(save.iconPositions)
            setInventory(save.inventory)
            setActiveItems(save.activeItems)
            activeItemsRef.current = save.activeItems
            setEmployees(save.employees)
            employeesRef.current = save.employees
            nextEmpIdRef.current = save.nextEmpId
            setVpnOn(save.vpnOn)
            setPendingFine(save.pendingFine)
            triggeredDaysRef.current = new Set(save.triggeredDays)
            sleepTriggeredDaysRef.current = new Set(save.sleepTriggeredDays)
            statsRef.current = {
                mailEarned:      save.mailEarned      ?? 0,
                employeeEarned:  save.employeeEarned  ?? 0,
                baccaratEarned:  save.baccaratEarned  ?? 0,
                baccaratLost:    save.baccaratLost    ?? 0,
                coinEarned:      save.coinEarned      ?? 0,
                coinLost:        save.coinLost        ?? 0,
                diceEarned:      save.diceEarned      ?? 0,
                diceLost:        save.diceLost        ?? 0,
                plinkoEarned:    save.plinkoEarned    ?? 0,
                plinkoLost:      save.plinkoLost      ?? 0,
            }
            logsRef.current = save.logs ?? []
            if (save.gameEvents) restoreGameEvents(save.gameEvents)
            if (save.lotteryPending) setLotteryPending(save.lotteryPending)
            if (save.lotteryHistory) setLotteryHistory(save.lotteryHistory)
        } else {
            // 새 게임: 모든 싱글톤 상태 초기화
            time.jumpTo(6 * 3600)  // 1일차 오전 06:00
            baccaratEngine.reset()
        }
        setSaveLoaded(true)
        time.start()
        baccaratEngine.start()
        return () => time.stop()
    }, [])

    // 게임 시간 10분(600 게임초)마다 직원 수익 지급
    useEffect(() => {
        const GAME_ONE_MIN = 60
        const unsub = time.subscribe(() => {
            const gs = time.get().totalGameSeconds
            if (lastPayoutRef.current === null) {
                lastPayoutRef.current = gs
                return
            }
            const hour = Math.floor(gs / 3600) % 24
            if (hour < 9 || hour >= 18) {
                lastPayoutRef.current = gs  // 퇴근 중엔 기준점을 현재로 유지
                return
            }
            if (gs - lastPayoutRef.current >= GAME_ONE_MIN) {
                lastPayoutRef.current += GAME_ONE_MIN
                const emps = employeesRef.current
                if (emps.length === 0) return
                const income = calcTotalPayoutPerMin(emps)
                if (income > 0) {
                    statsRef.current.employeeEarned += income
                    setAssets(prev => prev + income)
                    setPayoutTick(t => t + 1)
                }
            }
        })
        return () => { unsub() }
    }, [])

    // ── 복권 추첨 (브라우저 열람 여부와 무관하게 진행) ─────────────────────
    useEffect(() => {
        function runLotteryDraw() {
            if (lotteryAnim.phase !== 'idle') return
            setLotteryAnim({ phase: 'mixing', drawn: [], bonus: null, revealCount: 0 })
            lotteryTimersRef.current.forEach(clearTimeout)

            lotteryTimersRef.current = [setTimeout(() => {
                const nums = lotteryPick(6)
                const bn   = lotteryPick(1, nums)[0]
                setLotteryAnim({ phase: 'revealing', drawn: nums, bonus: bn, revealCount: 0 })

                const ts: ReturnType<typeof setTimeout>[] = []
                for (let i = 1; i <= 7; i++) {
                    ts.push(setTimeout(() => setLotteryAnim(a => ({ ...a, revealCount: i })), i * 700))
                }
                ts.push(setTimeout(() => {
                    const tickets = lotteryPendingRef.current
                    const prizes  = tickets.map(t => lotteryCalcPrize(t, nums, bn).amount)
                    const totalWin = prizes.reduce((a, b) => a + b, 0)
                    const gt = time.get()
                    const draw: LotteryDraw = {
                        id: gt.day * 24 + gt.hour,
                        timeLabel: `${gt.day}일차 ${String(gt.hour).padStart(2, '0')}:00`,
                        numbers: nums, bonus: bn,
                        tickets, prizes, totalWin,
                        claimed: false,
                    }
                    setLotteryHistory(prev => [draw, ...prev])
                    setLotteryPending([])
                    setLotteryAnim(a => ({ ...a, phase: 'result' }))
                    ts.push(setTimeout(() => setLotteryAnim(a => ({ ...a, phase: 'idle' })), 6000))
                }, 7 * 700 + 1200))
                lotteryTimersRef.current = ts
            }, 3000)]
        }

        const unsub = time.subscribe(() => {
            const { day, hour, minute } = time.get()
            const hourKey = day * 24 + hour
            if (LOTTERY_DRAW_MINUTES.includes(minute) && hourKey !== lotteryDrawHourRef.current) {
                lotteryDrawHourRef.current = hourKey
                runLotteryDraw()
            }
        })
        return () => { unsub(); lotteryTimersRef.current.forEach(clearTimeout) }
    }, [])

    function handleLotteryClaim(drawId: number) {
        const draw = lotteryHistoryRef.current.find(d => d.id === drawId)
        if (!draw || draw.claimed || draw.totalWin === 0) return
        setAssets(prev => prev + draw.totalWin)
        setLotteryHistory(prev => prev.map(d => d.id === drawId ? { ...d, claimed: true } : d))
    }

    function handleLotteryAddTicket(ticket: number[]) {
        setLotteryPending(prev => [...prev, ticket])
    }

    function handleLotterySpend(amount: number) {
        setAssets(prev => prev - amount)
    }

    function handleHireEmployee() {
        setAssets(prev => prev - EMPLOYEE_HIRE_COST)
        setEmployees(prev => {
            const next = [...prev, { id: nextEmpIdRef.current++, level: 0 }]
            employeesRef.current = next
            return next
        })
    }

    function handleUpgradeEmployee(id: number) {
        const emp = employees.find(e => e.id === id)
        if (!emp) return
        const cost = UPGRADE_TIERS[emp.level].upgradeCostToNext
        if (!cost) return
        setAssets(prev => prev - cost)
        setEmployees(prev => {
            const next = prev.map(e => e.id === id ? { ...e, level: e.level + 1 } : e)
            employeesRef.current = next
            return next
        })
    }

    const handleBaccaratBetResult = useCallback((result: BetResult) => {
        const net = result.pay - result.totalBet
        if (net > 0) statsRef.current.baccaratEarned += net
        else if (net < 0) statsRef.current.baccaratLost += Math.abs(net)

        const t = time.get()
        logsRef.current.push({
            kind: 'baccarat',
            day: t.day, hour: t.hour, minute: t.minute,
            bets: result.bets,
            winner: result.winner,
            pay: result.pay,
            totalBet: result.totalBet,
            net,
        })
    }, [])

    useEffect(() => {
        baccaratEngine.setBridge({
            getBalance: () => baccaratBalanceRef.current,
            onUpdate: handleBaccaratUpdate,
            onBetResult: handleBaccaratBetResult,
        })
    }, [])

    // 오전 9시 이벤트 감지
    useEffect(() => {
        const unsub = time.subscribe(() => {
            const t = time.get()
            if (t.hour < 9) return
            if (triggeredDaysRef.current.has(t.day)) return
            const event = gameEvents.get(t.day)
            if (!event) return
            triggeredDaysRef.current.add(t.day)
            const cost = (Math.floor(Math.random() * 91) + 10) * 10000
            setEventModal({ event, cost })
        })
        return () => { unsub() }
    }, [])

    function handleSleep() {
        const t = time.get()
        // 자정 이후(0~5시)엔 t.day가 이미 다음 날이므로 같은 날의 6시를 목표로 함
        const nextDay6Am = t.hour >= 6
            ? t.day * 24 * 3600 + 6 * 3600
            : (t.day - 1) * 24 * 3600 + 6 * 3600
        const sleepMinutes = (nextDay6Am - t.totalGameSeconds) / 60  // 남은 게임 분
        const MAX_SLEEP_MINUTES = 480  // 10시~6시 = 8시간 = 480분 = 100% 기준
        const recoveryPct = Math.min(100, (sleepMinutes / MAX_SLEEP_MINUTES) * 100)
        setSleepFadeActive(true)
        requestAnimationFrame(() => setSleepFadeDark(true))
        setTimeout(() => {
            time.jumpTo(nextDay6Am)
            fatigueStartGsRef.current = nextDay6Am
            setFatigue(prev => Math.max(0, prev - recoveryPct))
            setSleepFadeDark(false)
            setTimeout(() => {
                setSleepFadeActive(false)
                addNotice(`숙면을 취했습니다.\n피로도가 ${recoveryPct.toFixed(1)}% 회복되었습니다.`)
            }, 800)
        }, 800)
    }

    // 피로도: 게임 9분(540 게임초)마다 1% 증가 + 오후 10시 수면 알림
    useEffect(() => {
        const FATIGUE_TICK = 60  // 1 게임분(60 게임초)마다 ~0.1042% 증가 (= 1/9.6)
        const FATIGUE_PER_TICK = 60 / 576  // ≈ 0.10417
        const unsub = time.subscribe(() => {
            const t  = time.get()
            const gs = t.totalGameSeconds

            if (fatigueStartGsRef.current === null) {
                fatigueStartGsRef.current = gs
                return
            }

            const elapsed = gs - fatigueStartGsRef.current
            if (elapsed >= FATIGUE_TICK) {
                const ticks = Math.floor(elapsed / FATIGUE_TICK)
                fatigueStartGsRef.current += ticks * FATIGUE_TICK
                setFatigue(prev => clampFatigue(prev + ticks * FATIGUE_PER_TICK))
            }

            // 오후 10시 취침 알림 (하루 1회)
            if (t.hour === 22 && !sleepTriggeredDaysRef.current.has(t.day)) {
                sleepTriggeredDaysRef.current.add(t.day)
                setSleepModal(true)
                time.pause()
            }
        })
        return () => unsub()
    }, [])

    // 타이머 아이템 만료 감지 → 팡! + 스르륵 애니메이션
    useEffect(() => {
        const unsub = time.subscribe(() => {
            if (returningItemRef.current) return  // 이미 애니메이션 중
            const gs = time.get().totalGameSeconds
            const expired = activeItemsRef.current.find(item =>
                item.durationGs !== undefined &&
                item.usedAtGs !== undefined &&
                gs - item.usedAtGs >= item.durationGs
            )
            if (!expired) return
            // ref 즉시 갱신해 다음 틱에서 중복 트리거 방지
            activeItemsRef.current = activeItemsRef.current.filter(i => i.id !== expired.id)
            returningItemRef.current = expired
            setActiveItems(prev => prev.filter(i => i.id !== expired.id))
            setReturningItem(expired)
        })
        return () => unsub()
    }, [])

    // 마지막 날 정오 → 엔딩 트리거
    useEffect(() => {
        const unsub = time.subscribe(() => {
            if (endingTriggeredRef.current) return
            const t = time.get()
            if (t.day >= LAST_DAY && t.hour >= 12) {
                endingTriggeredRef.current = true
                doSave()
                const ending = resolveEnding(saveStateRef.current.bond)
                if (ending) onEnding(ending.id, { ...statsRef.current }, [...logsRef.current], [...unlockedIds])
            }
        })
        return () => unsub()
    }, [])

    // 친밀도 0 → 게임오버
    const gameOverTriggeredRef = useRef(false)
    useEffect(() => {
        if (!saveLoaded) return
        if (bond <= 0 && !gameOverTriggeredRef.current) {
            gameOverTriggeredRef.current = true
            const s = saveStateRef.current
            const st = statsRef.current
            saveGame(slot, {
                totalGameSeconds: time.get().totalGameSeconds,
                assets: assetsRef.current,
                accountBalance:   s.accountBalance,
                baccaratBalance:  s.baccaratBalance,
                diceBalance:      s.diceBalance,
                plinkoBalance:    s.plinkoBalance,
                darkwebBalance:   s.darkwebBalance,
                coinHoldings:     s.coinHoldings,
                coinAvgPrice:     s.coinAvgPrice,
                futuresPositions: s.futuresPositions,
                bond:             s.bond,
                fatigue:          s.fatigue,
                unlockedIds:      [...s.unlockedIds],
                iconPositions:    s.iconPositions,
                inventory:        s.inventory,
                activeItems:      activeItemsRef.current,
                employees:        employeesRef.current,
                nextEmpId:        nextEmpIdRef.current,
                vpnOn:            s.vpnOn,
                pendingFine:      s.pendingFine,
                triggeredDays:    [...triggeredDaysRef.current],
                sleepTriggeredDays: [...sleepTriggeredDaysRef.current],
                mailEarned:       st.mailEarned,
                employeeEarned:   st.employeeEarned,
                baccaratEarned:   st.baccaratEarned,
                baccaratLost:     st.baccaratLost,
                coinEarned:       st.coinEarned,
                coinLost:         st.coinLost,
                diceEarned:       st.diceEarned,
                diceLost:         st.diceLost,
                plinkoEarned:     st.plinkoEarned,
                plinkoLost:       st.plinkoLost,
                logs:             [...logsRef.current],
                gameOver:         true,
                gameEvents:       [...gameEvents.entries()],
                lotteryPending:   lotteryPendingRef.current,
                lotteryHistory:   lotteryHistoryRef.current,
            })
            onGameOver({ ...statsRef.current }, [...logsRef.current], [...unlockedIds])
        }
    }, [bond, saveLoaded])

    // ── 저장 가능한 최신 상태를 ref에 동기화 ────────────────────────────
    const saveStateRef = useRef({
        accountBalance, baccaratBalance, diceBalance, plinkoBalance, darkwebBalance,
        coinHoldings, coinAvgPrice, futuresPositions,
        bond, fatigue, unlockedIds, iconPositions,
        inventory, vpnOn, pendingFine,
    })
    useEffect(() => {
        saveStateRef.current = {
            accountBalance, baccaratBalance, diceBalance, plinkoBalance, darkwebBalance,
            coinHoldings, coinAvgPrice, futuresPositions,
            bond, fatigue, unlockedIds, iconPositions,
            inventory, vpnOn, pendingFine,
        }
    }, [accountBalance, baccaratBalance, diceBalance, plinkoBalance, darkwebBalance, coinHoldings, coinAvgPrice, futuresPositions, bond, fatigue, unlockedIds, iconPositions, inventory, vpnOn, pendingFine])

    function doSave() {
        const s = saveStateRef.current
        const st = statsRef.current
        saveGame(slot, {
            totalGameSeconds: time.get().totalGameSeconds,
            assets: assetsRef.current,
            accountBalance:   s.accountBalance,
            baccaratBalance:  s.baccaratBalance,
            diceBalance:      s.diceBalance,
            plinkoBalance:    s.plinkoBalance,
            darkwebBalance:   s.darkwebBalance,
            coinHoldings:     s.coinHoldings,
            coinAvgPrice:     s.coinAvgPrice,
            futuresPositions: s.futuresPositions,
            bond:             s.bond,
            fatigue:          s.fatigue,
            unlockedIds:      [...s.unlockedIds],
            iconPositions:    s.iconPositions,
            inventory:        s.inventory,
            activeItems:      activeItemsRef.current,
            employees:        employeesRef.current,
            nextEmpId:        nextEmpIdRef.current,
            vpnOn:            s.vpnOn,
            pendingFine:      s.pendingFine,
            triggeredDays:    [...triggeredDaysRef.current],
            sleepTriggeredDays: [...sleepTriggeredDaysRef.current],
            mailEarned:       st.mailEarned,
            employeeEarned:   st.employeeEarned,
            baccaratEarned:   st.baccaratEarned,
            baccaratLost:     st.baccaratLost,
            coinEarned:       st.coinEarned,
            coinLost:         st.coinLost,
            diceEarned:       st.diceEarned,
            diceLost:         st.diceLost,
            plinkoEarned:     st.plinkoEarned,
            plinkoLost:       st.plinkoLost,
            logs:             [...logsRef.current],
            gameEvents:       [...gameEvents.entries()],
            lotteryPending:   lotteryPendingRef.current,
            lotteryHistory:   lotteryHistoryRef.current,
        })
    }

    // ── 자동 저장 (30초마다) + 창 닫힐 때 저장 ──────────────────────────
    useEffect(() => {
        if (!saveLoaded) return
        doSave()  // 로드 완료 즉시 1회 저장 (슬롯 덮어쓰기로 새 게임도 초기화)
        const id = setInterval(doSave, 30000)

        function doSaveSync() {
            const s = saveStateRef.current
            const st = statsRef.current
            saveGameSync(slot, {
                totalGameSeconds: time.get().totalGameSeconds,
                assets: assetsRef.current,
                accountBalance:   s.accountBalance,
                baccaratBalance:  s.baccaratBalance,
                diceBalance:      s.diceBalance,
                plinkoBalance:    s.plinkoBalance,
                darkwebBalance:   s.darkwebBalance,
                coinHoldings:     s.coinHoldings,
                coinAvgPrice:     s.coinAvgPrice,
                futuresPositions: s.futuresPositions,
                bond:             s.bond,
                fatigue:          s.fatigue,
                unlockedIds:      [...s.unlockedIds],
                iconPositions:    s.iconPositions,
                inventory:        s.inventory,
                activeItems:      activeItemsRef.current,
                employees:        employeesRef.current,
                nextEmpId:        nextEmpIdRef.current,
                vpnOn:            s.vpnOn,
                pendingFine:      s.pendingFine,
                triggeredDays:    [...triggeredDaysRef.current],
                sleepTriggeredDays: [...sleepTriggeredDaysRef.current],
                mailEarned:       st.mailEarned,
                employeeEarned:   st.employeeEarned,
                baccaratEarned:   st.baccaratEarned,
                baccaratLost:     st.baccaratLost,
                coinEarned:       st.coinEarned,
                coinLost:         st.coinLost,
                diceEarned:       st.diceEarned,
                diceLost:         st.diceLost,
                plinkoEarned:     st.plinkoEarned,
                plinkoLost:       st.plinkoLost,
                logs:             [...logsRef.current],
                gameEvents:       [...gameEvents.entries()],
                lotteryPending:   lotteryPendingRef.current,
                lotteryHistory:   lotteryHistoryRef.current,
            })
        }

        window.addEventListener('beforeunload', doSaveSync)
        return () => {
            clearInterval(id)
            window.removeEventListener('beforeunload', doSaveSync)
        }
    }, [saveLoaded])

    // 아이콘 드래그 / 러버밴드 전역 이벤트
    useEffect(() => {
        function onMove(e: PointerEvent) {
            const desktop = desktopRef.current
            if (!desktop) return
            const rect = desktop.getBoundingClientRect()
            const mouseX = e.clientX - rect.left
            const mouseY = e.clientY - rect.top

            // 이미 드래그 중
            if (dragRef.current) {
                const updated = { ...dragRef.current, mouseX, mouseY }
                dragRef.current = updated
                setDrag(updated)
                return
            }

            // 아이콘 드래그 시작 (임계값 초과 시)
            if (pendingRef.current) {
                const p = pendingRef.current
                if (Math.hypot(e.clientX - p.startX, e.clientY - p.startY) <= DRAG_THRESHOLD) return
                const curSelected = selectedIdsRef.current
                const ids = curSelected.includes(p.id) ? [...curSelected] : [p.id]
                if (!curSelected.includes(p.id)) {
                    setSelectedIds([p.id])
                    selectedIdsRef.current = [p.id]
                }
                const positions = iconPositionsRef.current
                const startPositions: Record<string, IconPos> = {}
                ids.forEach(id => { startPositions[id] = positions[id] })
                const newDrag: DragState = { leadId: p.id, ids, mouseX, mouseY, grabOffsetX: p.grabOffsetX, grabOffsetY: p.grabOffsetY, startPositions }
                dragRef.current = newDrag
                pendingRef.current = null
                setDrag(newDrag)
                return
            }

            // 러버밴드 업데이트
            if (rubberBandPendingRef.current) {
                const start = rubberBandPendingRef.current
                if (Math.hypot(mouseX - start.x, mouseY - start.y) <= DRAG_THRESHOLD) return
                const x1 = Math.min(start.x, mouseX), y1 = Math.min(start.y, mouseY)
                const x2 = Math.max(start.x, mouseX), y2 = Math.max(start.y, mouseY)
                const rb = { x1, y1, x2, y2 }
                rubberBandRef.current = rb
                setRubberBand(rb)
                const positions = iconPositionsRef.current
                const sel = DESKTOP_ICONS.filter(icon => {
                    const pos = positions[icon.id]
                    const iL = pos.col * CELL_W + GRID_PAD, iT = pos.row * CELL_H + GRID_PAD
                    return !(iL + CELL_W < x1 || iL > x2 || iT + CELL_H < y1 || iT > y2)
                }).map(i => i.id)
                setSelectedIds(sel)
                selectedIdsRef.current = sel
            }
        }

        function onUp() {
            const d = dragRef.current
            if (d) {
                const desktop = desktopRef.current
                const leadStartPos = d.startPositions[d.leadId]
                const leadNewLeft = d.mouseX - d.grabOffsetX
                const leadNewTop  = d.mouseY - d.grabOffsetY
                let leadCol = Math.max(0, Math.round((leadNewLeft - GRID_PAD) / CELL_W))
                let leadRow = Math.max(0, Math.round((leadNewTop  - GRID_PAD) / CELL_H))
                if (desktop) {
                    leadCol = Math.min(leadCol, Math.floor((desktop.clientWidth  - GRID_PAD) / CELL_W) - 1)
                    leadRow = Math.min(leadRow, Math.floor((desktop.clientHeight - GRID_PAD) / CELL_H) - 1)
                }
                const dCol = leadCol - leadStartPos.col
                const dRow = leadRow - leadStartPos.row
                setIconPositions(prev => {
                    const next = { ...prev }
                    d.ids.forEach(id => {
                        const sp = d.startPositions[id]
                        let col = Math.max(0, sp.col + dCol)
                        let row = Math.max(0, sp.row + dRow)
                        if (desktop) {
                            col = Math.min(col, Math.floor((desktop.clientWidth  - GRID_PAD) / CELL_W) - 1)
                            row = Math.min(row, Math.floor((desktop.clientHeight - GRID_PAD) / CELL_H) - 1)
                        }
                        next[id] = { col, row }
                    })
                    if (d.ids.length === 1) {
                        const id = d.ids[0]
                        const swap = Object.entries(prev).find(([oid, p]) => oid !== id && p.col === next[id].col && p.row === next[id].row)
                        if (swap) next[swap[0]] = prev[id]
                    }
                    return next
                })
            } else if (pendingRef.current) {
                // 클릭 → 단일 선택
                const id = pendingRef.current.id
                setSelectedIds([id])
                selectedIdsRef.current = [id]
            }
            pendingRef.current = null
            dragRef.current = null
            rubberBandPendingRef.current = null
            rubberBandRef.current = null
            setDrag(null)
            setRubberBand(null)
        }

        window.addEventListener('pointermove', onMove)
        window.addEventListener('pointerup', onUp)
        return () => {
            window.removeEventListener('pointermove', onMove)
            window.removeEventListener('pointerup', onUp)
        }
    }, [])

    function handleIconPointerDown(id: string, e: ReactPointerEvent<HTMLDivElement>) {
        e.stopPropagation()
        const desktop = desktopRef.current
        if (!desktop) return
        const rect = desktop.getBoundingClientRect()
        const pos = iconPositions[id]
        const iconLeft = pos.col * CELL_W + GRID_PAD
        const iconTop  = pos.row * CELL_H + GRID_PAD
        const mouseX = e.clientX - rect.left
        const mouseY = e.clientY - rect.top
        pendingRef.current = {
            id,
            startX: e.clientX,
            startY: e.clientY,
            grabOffsetX: mouseX - iconLeft,
            grabOffsetY: mouseY - iconTop,
        }
    }

    function handleDesktopPointerDown(e: ReactPointerEvent<HTMLDivElement>) {
        const desktop = desktopRef.current
        if (!desktop) return
        const rect = desktop.getBoundingClientRect()
        rubberBandPendingRef.current = {
            x: e.clientX - rect.left,
            y: e.clientY - rect.top,
        }
        setSelectedIds([])
        selectedIdsRef.current = []
    }

    function openWindow(id: string) {
        if (id === 'browser' && !vpnOnRef.current) {
            triggerFine()
        }
        setOpenWindows((prev) => {
            if (prev.find((w) => w.id === id)) return bringToFront(prev, id)
            if (id === 'mail' && !prev.find((w) => w.id === 'mail')) {
                mailOpenRef.current = true
                setTimeout(() => {
                    if (!mailOpenRef.current) return
                    setMailQuest(pickRandomQuest())
                    setMailQuestDone(false)
                    requestAnimationFrame(() => setMailQuestVisible(true))
                }, 3000)
            }
            return [...prev, { id, offsetIndex: prev.length }]
        })
    }

    function closeWindow(id: string) {
        if (id === 'mail') {
            mailOpenRef.current = false
            if (questTimerRef.current !== null) {
                clearTimeout(questTimerRef.current)
                questTimerRef.current = null
            }
            setMailQuestVisible(false)
            setTimeout(() => { setMailQuest(null); setMailQuestDone(false) }, 400)
        }
        setOpenWindows((prev) => prev.filter((w) => w.id !== id))
    }

    const targetCell = drag ? {
        col: Math.max(0, Math.round((drag.mouseX - drag.grabOffsetX - GRID_PAD) / CELL_W)),
        row: Math.max(0, Math.round((drag.mouseY - drag.grabOffsetY - GRID_PAD) / CELL_H)),
    } : null

    function getIconPos(icon: IconDef): { left: number; top: number } {
        if (!drag || !drag.ids.includes(icon.id)) {
            const pos = iconPositions[icon.id]
            return { left: pos.col * CELL_W + GRID_PAD, top: pos.row * CELL_H + GRID_PAD }
        }
        const leadSP = drag.startPositions[drag.leadId]
        const leadL = drag.mouseX - drag.grabOffsetX
        const leadT = drag.mouseY - drag.grabOffsetY
        if (icon.id === drag.leadId) return { left: leadL, top: leadT }
        const thisSP = drag.startPositions[icon.id]
        return {
            left: leadL + (thisSP.col - leadSP.col) * CELL_W,
            top:  leadT + (thisSP.row - leadSP.row) * CELL_H,
        }
    }

    function handleUseItem(item: InventoryItem) {
        if (usingItem) return  // 애니메이션 중 중복 방지
        // 같은 종류 아이템이 이미 활성화되어 있으면 차단
        const baseId = item.id.split('-').slice(0, -1).join('-')
        const alreadyActive = activeItemsRef.current.some(a => a.id.startsWith(baseId + '-'))
        if (alreadyActive) {
            addNotice('이미 사용 중인 아이템입니다.')
            return
        }
        const containerEl = activeItemSlotRef.current
        const rect = containerEl?.getBoundingClientRect()
        const ITEM_W = 36
        const GAP    = 4
        const n = activeItemsRef.current.length
        const targetX = rect
            ? rect.left + n * (ITEM_W + GAP) + ITEM_W / 2
            : window.innerWidth - 160
        const targetY = rect ? rect.top + rect.height / 2 : 32
        setFlyTarget({ x: targetX, y: targetY })
        // 머니램: 사용 시점 자산 저장
        const itemToUse: InventoryItem = item.id.startsWith('moneyram')
            ? { ...item, savedValue: assetsRef.current }
            : item.id.startsWith('epinephrineCoffee')
            ? { ...item, usedAtGs: time.get().totalGameSeconds, durationGs: 24 * 3600 }
            : item
        setUsingItem(itemToUse)
        setInventory(prev => prev.filter(i => i.id !== item.id))
    }

    function handleUseAnimationComplete() {
        if (!usingItem) return
        setActiveItems(prev => [...prev, usingItem])
        if (usingItem.savedValue !== undefined) {
            addNotice(`₩${usingItem.savedValue.toLocaleString()}원을 기억했습니다.`)
        } else if (usingItem.durationGs !== undefined) {
            addNotice('24시간동안 피로도의 영향을 받지 않습니다.')
        }
        setUsingItem(null)
    }

    function handleActiveItemClick(item: InventoryItem) {
        if (item.savedValue !== undefined) setConfirmRevertItem(item)
    }

    function handleRevert() {
        if (!confirmRevertItem) return
        setActiveItems(prev => prev.filter(i => i.id !== confirmRevertItem.id))
        setReturningItem(confirmRevertItem)
        setConfirmRevertItem(null)
    }

    function handleReturnAnimationComplete() {
        if (returningItem?.savedValue !== undefined) {
            setAssets(returningItem.savedValue)
            addNotice(`보유자산을 ₩${returningItem.savedValue.toLocaleString()}원으로 되돌렸습니다.`)
        }
        returningItemRef.current = null
        setReturningItem(null)
    }

    function handleEventPay() {
        if (!eventModal) return
        setAssets(prev => prev - eventModal.cost)
        setBond(prev => Math.min(100, prev + 15))
        setEventModal(null)
    }

    function handleEventDefer() {
        setBond(prev => Math.max(0, prev - 20))
        setEventModal(null)
    }

    function handleIconDoubleClick(icon: IconDef) {
        if (icon.unlockCost && !unlockedIds.has(icon.id)) {
            openPrompt({ kind: 'unlock', icon })
            return
        }
        openWindow(icon.id)
    }

    return (
        <div className="in-game">
            <DayOverlay />
            <MailQuestBar
                visible={mailQuestVisible}
                quest={mailQuest}
                completed={mailQuestDone}
                onTimeout={startNextQuest}
            />
            <PhoneCall
                visible={phoneCallVisible}
                assets={assets}
                onDismiss={() => setPhoneCallVisible(false)}
                onOpen={() => time.pause()}
                onAccept={(cost) => {
                    setAssets(prev => prev - cost)
                    setBond(prev => Math.min(100, prev + 10))
                    time.resume()
                }}
                onDecline={() => {
                    setBond(prev => Math.max(0, prev - 8))
                    time.resume()
                }}
                onReject={() => {
                    setBond(prev => Math.max(0, prev - 7))
                }}
                onMissed={() => {
                    setBond(prev => Math.max(0, prev - 5))
                }}
            />
            {eventModal && (
                <EventModal
                    event={eventModal.event}
                    cost={eventModal.cost}
                    assets={assets}
                    onPay={handleEventPay}
                    onDefer={handleEventDefer}
                />
            )}
            <Header
                assets={assets}
                onPhone={() => setPhoneCallVisible(true)}
                onSleep={handleSleep}
                pendingFine={pendingFine}
                onFineClick={() => { if (pendingFine != null) openPrompt({ kind: 'fine', amount: pendingFine }) }}
                activeItems={activeItems}
                activeItemSlotRef={el => { activeItemSlotRef.current = el }}
                onActiveItemClick={handleActiveItemClick}
            />

            <main
                ref={desktopRef}
                className={`in-game__desktop${drag ? ' in-game__desktop--dragging' : ''}`}
                style={{ backgroundImage: `radial-gradient(circle, rgba(255,255,255,0.06) 1.5px, transparent 1.5px), url(${desktopBg})` }}
                onPointerDown={handleDesktopPointerDown}
            >
                <BondBar value={bond} />
                <FatigueBar value={fatigue} />
                {unlockedIds.has('browser') && <VpnWidget on={vpnOn} onToggle={() => setVpnOn(v => !v)} />}
                <InventoryPanel items={inventory} onUse={handleUseItem} />
                <FavoritesPanel
                    items={FAVORITE_ICONS.map(icon => ({
                        id: icon.id,
                        imageUrl: icon.imageUrl,
                        name: icon.name,
                        tooltip: icon.tooltip,
                        locked: !unlockedIds.has(icon.id),
                        unlockCost: icon.unlockCost,
                    }))}
                    onItemClick={id => {
                        const icon = ICONS.find(i => i.id === id)!
                        handleIconDoubleClick(icon)
                    }}
                />

                {/*<Dock*/}
                {/*    items={ICONS.map(icon => ({*/}
                {/*        id: icon.id,*/}
                {/*        imageUrl: icon.imageUrl,*/}
                {/*        name: icon.name,*/}
                {/*        locked: !!icon.unlockCost && !unlockedIds.has(icon.id),*/}
                {/*        isOpen: openWindows.some(w => w.id === icon.id),*/}
                {/*    }))}*/}
                {/*    onOpen={id => handleIconDoubleClick(ICONS.find(i => i.id === id)!)}*/}
                {/*/>*/}

                <EmployeePanel
                    employees={employees}
                    assets={assets}
                    payoutTick={payoutTick}
                    onRequestHire={() => openPrompt({ kind: 'hire' })}
                    onRequestUpgrade={emp => openPrompt({ kind: 'upgrade', emp })}
                />

                {/* 드롭 위치 힌트 */}
                {targetCell && (
                    <div
                        className="in-game__drop-hint"
                        style={{
                            left: targetCell.col * CELL_W + GRID_PAD,
                            top:  targetCell.row * CELL_H + GRID_PAD,
                        }}
                    />
                )}

                {rubberBand && (
                    <div
                        className="in-game__rubber-band"
                        style={{
                            left: rubberBand.x1,
                            top:  rubberBand.y1,
                            width:  rubberBand.x2 - rubberBand.x1,
                            height: rubberBand.y2 - rubberBand.y1,
                        }}
                    />
                )}

                {DESKTOP_ICONS.map((icon) => {
                    const isDragging = drag !== null && drag.ids.includes(icon.id)
                    const isLocked   = !!icon.unlockCost && !unlockedIds.has(icon.id)
                    const { left, top } = getIconPos(icon)
                    const desktopMidY = (window.innerHeight - 64) / 2
                    const tooltipDir: 'up' | 'down' = top < desktopMidY ? 'down' : 'up'
                    return (
                        <DesktopIcon
                            key={icon.id}
                            imageUrl={icon.imageUrl}
                            name={icon.name}
                            tooltip={icon.tooltip}
                            tooltipDirection={tooltipDir}
                            dragging={isDragging}
                            selected={selectedIds.includes(icon.id)}
                            locked={isLocked}
                            style={{ left, top, zIndex: isDragging ? 50 : 1 }}
                            onDoubleClick={() => handleIconDoubleClick(icon)}
                            onPointerDown={(e) => handleIconPointerDown(icon.id, e)}
                        />
                    )
                })}

                {openWindows.map(({id, offsetIndex}, index) => {
                    const meta = WINDOW_META[id]
                    return (
                        <BrowserWindow
                            key={id}
                            title={meta.name}
                            url={meta.url}
                            zIndex={100 + index}
                            offsetIndex={offsetIndex}
                            {...(id === 'lottery' ? { maxW: 520, maxH: 820 } : {})}
                            onClose={() => closeWindow(id)}
                            onFocus={() => setOpenWindows((prev) => bringToFront(prev, id))}
                        >
                            {id === 'mail' ? <MailApp quest={mailQuest} onQuestComplete={(reward) => {
                                statsRef.current.mailEarned += reward
                                setAssets(prev => prev + reward)
                                setMailQuestDone(true)
                                if (mailQuest) {
                                    const t = time.get()
                                    logsRef.current.push({
                                        kind: 'mail',
                                        day: t.day, hour: t.hour, minute: t.minute,
                                        fileName: mailQuest.fileName,
                                        targetEmail: mailQuest.targetEmail,
                                        reward,
                                    })
                                }
                                if (questTimerRef.current !== null) clearTimeout(questTimerRef.current)
                                questTimerRef.current = setTimeout(() => {
                                    questTimerRef.current = null
                                    startNextQuest()
                                }, 3000)
                            }}/> :
                                id === 'finder' ? <FinderApp visibleQuestFile={mailQuestDone ? null : mailQuest} /> :
                                    id === 'coin' ? <CoinApp assets={assets} accountBalance={accountBalance}
                                                             coinHoldings={coinHoldings} coinAvgPrice={coinAvgPrice}
                                                             futuresPositions={futuresPositions}
                                                             onDeposit={handleDeposit} onWithdraw={handleWithdraw}
                                                             onBuyCoin={handleBuyCoin} onSellCoin={handleSellCoin}
                                                             onOpenFutures={handleOpenFutures}
                                                             onCloseFutures={handleCloseFutures}
                                                             onLiquidateFutures={handleLiquidateFutures}/> :
                                        id === 'Baccarat' ? <BaccaratApp assets={assets} accountBalance={baccaratBalance} onUpdateAssets={handleBaccaratUpdate} onDeposit={handleBaccaratDeposit} onWithdraw={handleBaccaratWithdraw} /> :
                                        id === 'dice' ? <DiceApp assets={assets} balance={diceBalance} onDeposit={handleDiceDeposit} onWithdraw={handleDiceWithdraw} onResult={handleDiceResult} /> :
                                        id === 'plinko' ? <PlinkoApp assets={assets} balance={plinkoBalance} onDeposit={handlePlinkoDeposit} onWithdraw={handlePlinkoWithdraw} onResult={handlePlinkoResult} /> :
                                        id === 'lottery'  ? <LotteryApp
                                            assets={assets}
                                            onSpend={handleLotterySpend}
                                            pending={lotteryPending}
                                            onAddTicket={handleLotteryAddTicket}
                                            history={lotteryHistory}
                                            onClaim={handleLotteryClaim}
                                            anim={lotteryAnim}
                                          /> :
                                        id === 'calendar' ? <CalendarApp /> :
                                        id === 'browser'  ? <BrowserApp
                                            vpnOn={vpnOn}
                                            assets={assets}
                                            darkwebBalance={darkwebBalance}
                                            inventoryCount={inventory.length}
                                            onDeposit={amount => { setAssets(prev => prev - amount); setDarkwebBalance(prev => prev + amount) }}
                                            onPurchase={item => {
                                              setDarkwebBalance(prev => prev - item.price)
                                              setInventory(prev => prev.length < 6 ? [...prev, item] : prev)
                                            }}
                                          /> :
                                        null}
                        </BrowserWindow>
                    )
                })}
            </main>

            {/* ── 통합 타입라이터 프롬프트 ── */}
            <div style={{ opacity: promptVisible ? 1 : 0, transition: `opacity ${PROMPT_FADE_MS}ms ease`, pointerEvents: promptVisible ? 'auto' : 'none' }}>
            {activePrompt && (() => {
                const { data, key } = activePrompt
                if (data.kind === 'notice')
                    return <TypewriterNotice key={key} text={data.text} onDone={closePrompt} />
                if (data.kind === 'unlock')
                    return (
                        <UnlockPrompt
                            key={key}
                            name={data.icon.name}
                            cost={data.icon.unlockCost!}
                            assets={assets}
                            onConfirm={() => {
                                setAssets(prev => prev - data.icon.unlockCost!)
                                setUnlockedIds(prev => new Set([...prev, data.icon.id]))
                                closePrompt()
                                setTimeout(() => openPrompt({ kind: 'notice', text: `${data.icon.name.trim()}이 해금되었습니다.` }), 280)
                            }}
                            onCancel={closePrompt}
                        />
                    )
                if (data.kind === 'fine')
                    return (
                        <PendingFinePrompt
                            key={key}
                            amount={data.amount}
                            assets={assets}
                            onPay={() => { setAssets(prev => prev - data.amount); setPendingFine(null); closePrompt() }}
                            onCancel={closePrompt}
                        />
                    )
                if (data.kind === 'hire')
                    return (
                        <EmployeePrompt
                            key={key}
                            text={`새 직원을 고용합니다.\n1분당 ₩${UPGRADE_TIERS[0].incomePerMin.toLocaleString()}원의 수익을 냅니다.\n직원은 한 명당 200만원의 월급을 요구 합니다.\n직원을 고용 하시겠습니까?`}
                            confirmLabel="고용하기"
                            canConfirm={assets >= EMPLOYEE_HIRE_COST}
                            onConfirm={() => { handleHireEmployee(); closePrompt() }}
                            onCancel={closePrompt}
                        />
                    )
                if (data.kind === 'upgrade') {
                    const tier = UPGRADE_TIERS[data.emp.level]
                    const upgradeCost = tier.upgradeCostToNext ?? 0
                    const nextIncome = UPGRADE_TIERS[data.emp.level + 1]?.incomePerMin
                    return (
                        <EmployeePrompt
                            key={key}
                            text={`직원에게 성과금을 지급합니다.\n수익이 ₩${tier.incomePerMin.toLocaleString()}/m에서 ₩${nextIncome?.toLocaleString()}/m으로 오릅니다.\n성과금은 ₩${upgradeCost.toLocaleString()}입니다.`}
                            confirmLabel="지급하기"
                            canConfirm={assets >= upgradeCost}
                            onConfirm={() => { handleUpgradeEmployee(data.emp.id); closePrompt() }}
                            onCancel={closePrompt}
                        />
                    )
                }
                return null
            })()}
            </div>
            <div className={`in-game__vpn-glow${vpnOn ? ' in-game__vpn-glow--on' : ''}`} />

            {fatigue >= 100 && <FatigueBlur activeItems={activeItems} />}

            {sleepFadeActive && (
                <div className={`in-game__sleep-fade${sleepFadeDark ? ' in-game__sleep-fade--dark' : ''}`} />
            )}

            {usingItem && (
                <ItemUseAnimation
                    item={usingItem}
                    flyTarget={flyTarget}
                    onComplete={handleUseAnimationComplete}
                />
            )}

            {returningItem && (
                <ItemReturnAnimation
                    item={returningItem}
                    onComplete={handleReturnAnimationComplete}
                />
            )}


            {sleepModal && (
                <div className="in-game__revert-overlay" onClick={() => { setSleepModal(false); time.resume() }}>
                    <p className="in-game__revert-question">
                        취침 시간입니다.{'\n'}취침으로 피로도를 회복하세요.
                    </p>
                    <div className="in-game__revert-actions">
                        <button
                            className="in-game__revert-btn"
                            onClick={e => {
                                e.stopPropagation()
                                setSleepModal(false)
                                // 페이드 인 (화면 어두워짐) — time은 페이드 동안 계속 정지
                                setSleepFadeActive(true)
                                requestAnimationFrame(() => setSleepFadeDark(true))
                                setTimeout(() => {
                                    // 피크 암흑: 시간 다음날 오전 6시로 점프 + 피로도 초기화
                                    const t = time.get()
                                    const nextDay6Am = t.day * 24 * 3600 + 6 * 3600
                                    time.jumpTo(nextDay6Am)
                                    fatigueStartGsRef.current = nextDay6Am
                                    setFatigue(0)
                                    // 페이드 아웃 후 재개
                                    setSleepFadeDark(false)
                                    setTimeout(() => {
                                        setSleepFadeActive(false)
                                        time.resume()
                                        addNotice('숙면을 취했습니다.\n피로도가 회복되었습니다.')
                                    }, 800)
                                }, 800)
                            }}
                        >
                            예
                        </button>
                        <button
                            className="in-game__revert-btn in-game__revert-btn--no"
                            onClick={e => { e.stopPropagation(); setSleepModal(false); time.resume() }}
                        >
                            아니오
                        </button>
                    </div>
                </div>
            )}

            {confirmRevertItem && !returningItem && (
                <div className="in-game__revert-overlay" onClick={() => setConfirmRevertItem(null)}>
                    <p className="in-game__revert-question">보유자산을 되돌리겠습니까?</p>
                    <div className="in-game__revert-actions">
                        <button
                            className="in-game__revert-btn"
                            onClick={e => { e.stopPropagation(); handleRevert() }}
                        >
                            예
                        </button>
                        <button
                            className="in-game__revert-btn in-game__revert-btn--no"
                            onClick={() => setConfirmRevertItem(null)}
                        >
                            아니오
                        </button>
                    </div>
                </div>
            )}

            {fineModal && (
                <CyberFineModal
                    amount={fineModal.amount}
                    assets={assets}
                    gameTime={fineModal.gameTime}
                    visible={fineModalVisible}
                    onPay={() => {
                        setAssets(prev => prev - fineModal.amount)
                        closeFineModal()
                    }}
                    onDefer={() => {
                        setPendingFine(prev => (prev ?? 0) + Math.round(fineModal.amount * 1.02))
                        closeFineModal()
                    }}
                />
            )}

        </div>
    )
}

export default InGame
