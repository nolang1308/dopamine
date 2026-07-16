import { useState, useEffect, useRef } from 'react'
import './SpacebarHint.scss'

interface Props {
  onComplete: () => void
  light?: boolean  // true = 밝은 텍스트 (어두운 배경용)
}

const HOLD_DURATION = 2000 // ms

export default function SpacebarHint({ onComplete, light }: Props) {
  const [progress, setProgress] = useState(0)
  const holdStartRef = useRef<number | null>(null)
  const rafRef       = useRef<number | null>(null)
  const doneRef      = useRef(false)
  const onCompleteRef = useRef(onComplete)
  onCompleteRef.current = onComplete

  useEffect(() => {
    function tick() {
      if (holdStartRef.current !== null) {
        const p = Math.min(1, (performance.now() - holdStartRef.current) / HOLD_DURATION)
        setProgress(p)
        if (p >= 1 && !doneRef.current) {
          doneRef.current = true
          onCompleteRef.current()
          return
        }
      }
      rafRef.current = requestAnimationFrame(tick)
    }

    function onKeyDown(e: KeyboardEvent) {
      if (e.code !== 'Space' || e.repeat || doneRef.current) return
      e.preventDefault()
      if (holdStartRef.current === null) {
        holdStartRef.current = performance.now()
        rafRef.current = requestAnimationFrame(tick)
      }
    }

    function onKeyUp(e: KeyboardEvent) {
      if (e.code !== 'Space') return
      holdStartRef.current = null
      setProgress(0)
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current)
        rafRef.current = null
      }
    }

    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current)
    }
  }, [])

  return (
    <div className={`spacebar-hint${light ? ' spacebar-hint--light' : ''}`}>
      <span className="spacebar-hint__label">스페이스바를 눌러 돌아가기</span>
      <div className="spacebar-hint__track">
        <div
          className="spacebar-hint__fill"
          style={{ width: `${progress * 100}%` }}
        />
      </div>
    </div>
  )
}
