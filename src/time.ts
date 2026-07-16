// 절대시간(AbsoluteTime) 관리 모듈
// 게임 내 모든 시간 개념은 이 파일을 통해서만 접근한다.
// 기본 비율: 실제 1초 = 게임 2분 (speed=1 기준)
// _speed=1 → realDelta * 120 game seconds per real second

const GAME_SECONDS_PER_REAL_SECOND = 120

export interface AbsoluteTime {
  day: number
  hour: number
  minute: number
  second: number
  totalGameSeconds: number
}

type Subscriber = () => void

// 초기 게임 시간: 1일차 오전 06:00
const INITIAL_GAME_SECONDS = 6 * 3600

let _totalGameSeconds = INITIAL_GAME_SECONDS
let _speed = 1
let _paused = false
let _lastTimestamp: number | null = null
let _rafId: number | null = null
const _subscribers = new Set<Subscriber>()

function _notify() {
  _subscribers.forEach((fn) => fn())
}

function _tick(timestamp: number) {
  if (_lastTimestamp !== null && !_paused) {
    const realDelta = (timestamp - _lastTimestamp) / 1000
    _totalGameSeconds += realDelta * _speed * GAME_SECONDS_PER_REAL_SECOND
  }
  _lastTimestamp = timestamp
  _notify()
  _rafId = requestAnimationFrame(_tick)
}

export const time = {
  start() {
    if (_rafId !== null) return
    _rafId = requestAnimationFrame(_tick)
  },

  stop() {
    if (_rafId !== null) {
      cancelAnimationFrame(_rafId)
      _rafId = null
      _lastTimestamp = null
    }
  },

  pause() {
    _paused = true
  },

  resume() {
    _paused = false
  },

  setSpeed(n: number) {
    _speed = n
  },

  isPaused() {
    return _paused
  },

  getSpeed() {
    return _speed
  },

  get(): AbsoluteTime {
    const total = Math.floor(_totalGameSeconds)
    const second = total % 60
    const totalMinutes = Math.floor(total / 60)
    const minute = totalMinutes % 60
    const totalHours = Math.floor(totalMinutes / 60)
    const hour = totalHours % 24
    const day = Math.floor(totalHours / 24) + 1
    return { day, hour, minute, second, totalGameSeconds: _totalGameSeconds }
  },

  subscribe(fn: Subscriber) {
    _subscribers.add(fn)
    return () => { _subscribers.delete(fn) }
  },

  jumpTo(targetSeconds: number) {
    _totalGameSeconds = targetSeconds
    _lastTimestamp = null  // 다음 프레임에 delta 누산 방지
  },
}
