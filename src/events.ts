const GAME_START = new Date(2026, 11, 1) // 2026-12-01

const WEEKDAY_EVENTS = ['학부모 참관 수업', '학예회', '월세 지불', '월급지급날']
const WEEKEND_EVENTS = ['놀이공원', '가족여행']

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

function generate(): Map<number, string> {
  const map = new Map<number, string>()
  const weekdays: number[] = []
  const weekends: number[] = []

  // 첫째 주(day 1–7) 제외, December 8–31
  for (let day = 8; day <= 31; day++) {
    const date = new Date(GAME_START)
    date.setDate(date.getDate() + day - 1)
    const dow = date.getDay()
    if (dow === 0 || dow === 6) weekends.push(day)
    else weekdays.push(day)
  }

  shuffle(weekdays).slice(0, WEEKDAY_EVENTS.length).forEach((day, i) => {
    map.set(day, WEEKDAY_EVENTS[i])
  })

  shuffle(weekends).slice(0, WEEKEND_EVENTS.length).forEach((day, i) => {
    map.set(day, WEEKEND_EVENTS[i])
  })

  return map
}

// 게임 시작 시 한 번 생성, 이후 고정
export const gameEvents: Map<number, string> = generate()

// 저장된 데이터로 복원
export function restoreGameEvents(entries: [number, string][]) {
  gameEvents.clear()
  for (const [day, event] of entries) {
    gameEvents.set(day, event)
  }
}
