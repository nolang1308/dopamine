import moneyramIcon from '../ImageAssets/moneyram_item_icon.png'
import epinephrineIcon from '../ImageAssets/epinephrine_coffee_item_icon.png'

export interface MarketItem {
  id: string
  glyph: string
  name: string
  desc: string
  count: number
  price: number
  icon?: string
}

// 인벤토리에 저장되는 아이템 인스턴스 (구매 시 고유 id 발급)
export interface InventoryItem {
  id: string
  glyph: string
  name: string
  desc: string
  price: number
  icon?: string
  savedValue?: number   // 머니램: 사용 시점의 보유자산
  usedAtGs?: number     // 타이머 아이템: 사용 시점 totalGameSeconds
  durationGs?: number   // 타이머 아이템: 지속 시간 (게임초)
}

export function toInventoryItem(market: MarketItem): InventoryItem {
  return {
    id: `${market.id}-${Date.now()}`,
    glyph: market.glyph,
    name: market.name,
    desc: market.desc,
    price: market.price,
    icon: market.icon,
  }
}

export const MARKET_ITEMS: MarketItem[] = [
  {
    id: 'moneyram',
    glyph: '⬡',
    name: '머니램',
    desc: '일시적으로 보유자산을 저장합니다.\n원하는 때에 저장한 자산으로 되돌릴 수 있습니다.',
    count: 3_812,
    price: 300_000,
    icon: moneyramIcon,
  },
  {
    id: 'epinephrineCoffee',
    glyph: '⌖',
    name: '에피네프린 커피',
    desc: '교감신경을 강력하게 활성화 합니다.\n24시간 동안 피로도에 영향을 받지 않습니다.',
    count: 1_247,
    price: 100_000,
    icon:epinephrineIcon,
  },
  {
    id: 'finance',
    glyph: '◈',
    name: '금융 정보',
    desc: '신용카드·계좌·암호화폐 자금세탁 패키지',
    count: 9_443,
    price: 800_000,
  },
  {
    id: 'exploit',
    glyph: '⌘',
    name: '익스플로잇',
    desc: '제로데이·RAT·랜섬웨어 패키지',
    count: 622,
    price: 2_000_000,
  },
  {
    id: 'ids',
    glyph: '▣',
    name: '위조 서류',
    desc: '여권·신분증·면허증 고품질 위조본',
    count: 2_108,
    price: 1_200_000,
  },
  {
    id: 'hire',
    glyph: '◉',
    name: '청부 서비스',
    desc: '해킹·감시·기타 의뢰 대행',
    count: 387,
    price: 3_000_000,
  },
]
