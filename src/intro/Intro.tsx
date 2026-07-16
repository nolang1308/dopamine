import { useEffect, useRef, useState } from 'react'
import './Intro.scss'

interface Props {
  onComplete: () => void
}

const LINES = [
  '2024년.',
  '당신은 빚을 갚아야 한다.',
  '남은 건 노트북 하나와 인터넷 연결.',
  '무엇을 선택하든, 결과는 당신의 것이다.',
]

const HOLD_SECS = 3
const RADIUS = 34
const CIRCUMFERENCE = 2 * Math.PI * RADIUS

function Intro({ onComplete }: Props) {
  const [visibleCount, setVisibleCount] = useState(0)
  const [done, setDone] = useState(false)
  const [holding, setHolding] = useState(false)
  const [holdProgress, setHoldProgress] = useState(0)
  const [leaving, setLeaving] = useState(false)

  const holdStartRef   = useRef<number | null>(null)
  const rafRef         = useRef<number | null>(null)
  const onCompleteRef  = useRef(onComplete)
  onCompleteRef.current = onComplete

  function triggerComplete() {
    if (leaving) return
    setLeaving(true)
    setTimeout(() => onCompleteRef.current(), 700)
  }

  useEffect(() => {
    const timers: ReturnType<typeof setTimeout>[] = []
    LINES.forEach((_, i) => {
      timers.push(setTimeout(() => setVisibleCount(i + 1), 800 + i * 1400))
    })
    timers.push(setTimeout(() => setDone(true), 800 + LINES.length * 1400 + 600))
    return () => timers.forEach(clearTimeout)
  }, [])

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.code !== 'Space') return
      e.preventDefault()
      if (holdStartRef.current !== null) return

      holdStartRef.current = performance.now()
      setHolding(true)

      function tick() {
        if (holdStartRef.current === null) return
        const elapsed  = (performance.now() - holdStartRef.current) / 1000
        const progress = Math.min(elapsed / HOLD_SECS, 1)
        setHoldProgress(progress)
        if (progress >= 1) {
          triggerComplete()
        } else {
          rafRef.current = requestAnimationFrame(tick)
        }
      }
      rafRef.current = requestAnimationFrame(tick)
    }

    function onKeyUp(e: KeyboardEvent) {
      if (e.code !== 'Space') return
      holdStartRef.current = null
      setHolding(false)
      setHoldProgress(0)
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current)
        rafRef.current = null
      }
    }

    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup',   onKeyUp)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup',   onKeyUp)
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current)
    }
  }, [leaving])

  const remainingSecs = Math.ceil(HOLD_SECS * (1 - holdProgress))
  const dashOffset    = CIRCUMFERENCE * (1 - holdProgress)

  return (
    <div className={`intro${leaving ? ' intro--leaving' : ''}`}>
      <div className="intro__lines">
        {LINES.map((line, i) => (
          <p
            key={i}
            className={`intro__line ${i < visibleCount ? 'intro__line--visible' : ''}`}
          >
            {line}
          </p>
        ))}
      </div>

      {done && (
        <button className="intro__skip" onClick={triggerComplete}>
          시작하기
        </button>
      )}

      <div className={`intro__hint${holding ? ' intro__hint--hidden' : ''}`}>
        스페이스바를 눌러 SKIP
      </div>

      <div className={`intro__hold${holding ? ' intro__hold--visible' : ''}`}>
        <svg width="88" height="88" viewBox="0 0 88 88">
          <circle
            cx="44" cy="44" r={RADIUS}
            fill="none"
            stroke="rgba(255, 225, 0, 0.15)"
            strokeWidth="5"
          />
          <circle
            cx="44" cy="44" r={RADIUS}
            fill="none"
            stroke="#FFE100"
            strokeWidth="5"
            strokeLinecap="round"
            strokeDasharray={CIRCUMFERENCE}
            strokeDashoffset={dashOffset}
            transform="rotate(-90 44 44)"
          />
          <text
            x="44" y="52"
            textAnchor="middle"
            fill="#FFE100"
            fontSize="26"
            fontFamily="Memoment, system-ui"
            fontWeight="700"
          >
            {remainingSecs}
          </text>
        </svg>
      </div>
    </div>
  )
}

export default Intro
