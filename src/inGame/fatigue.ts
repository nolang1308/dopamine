export const FATIGUE_MIN = 0
export const FATIGUE_MAX = 100

export function clampFatigue(v: number) {
  return Math.max(FATIGUE_MIN, Math.min(FATIGUE_MAX, v))
}

// 피로도 단계별 상태 레이블
export function fatigueLabel(v: number): string {
  if (v <= 20) return '매우 좋음'
  if (v <= 40) return '양호'
  if (v <= 60) return '피곤함'
  if (v <= 80) return '매우 피곤함'
  return '탈진'
}

// 피로도 단계별 색상 (CSS 색상 문자열)
export function fatigueColor(v: number): string {
  if (v <= 30) return '#4ade80'   // 초록
  if (v <= 55) return '#facc15'   // 노랑
  if (v <= 75) return '#fb923c'   // 주황
  return '#f87171'                // 빨강
}
