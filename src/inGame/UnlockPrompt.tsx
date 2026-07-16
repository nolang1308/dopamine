import { useEffect, useRef, useState } from 'react'
import './UnlockPrompt.scss'

interface Props {
  name: string
  cost: number
  assets: number
  onConfirm: () => void
  onCancel: () => void
}

const SPEED = 24
const FADE_DURATION = 220

export default function UnlockPrompt({ name, cost, assets, onConfirm, onCancel }: Props) {
  const text = `해당 아이콘을 해금하기 위해 — ₩${cost.toLocaleString()}원이 필요합니다.\n해당 아이콘을 해금 하시겠습니까?`
  const [displayed, setDisplayed] = useState('')
  const [buttonsVisible, setButtonsVisible] = useState(false)
  const [fading, setFading] = useState(false)
  const canAfford = assets >= cost

  const onConfirmRef = useRef(onConfirm)
  const onCancelRef  = useRef(onCancel)
  useEffect(() => { onConfirmRef.current = onConfirm; onCancelRef.current = onCancel })

  useEffect(() => {
    setDisplayed('')
    setButtonsVisible(false)
    let i = 0
    const id = setInterval(() => {
      i++
      setDisplayed(text.slice(0, i))
      if (i >= text.length) {
        clearInterval(id)
        setTimeout(() => setButtonsVisible(true), 200)
      }
    }, SPEED)
    return () => clearInterval(id)
  }, [text])

  function dismiss(cb: () => void) {
    setFading(true)
    setTimeout(cb, FADE_DURATION)
  }

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') dismiss(() => onCancelRef.current())
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  return (
    <div className={`unlock-prompt${fading ? ' unlock-prompt--fading' : ''}`}>
      <span className="unlock-prompt__text" style={{ whiteSpace: 'pre-line' }}>{displayed}</span>
      <div className={`unlock-prompt__actions${buttonsVisible ? ' unlock-prompt__actions--visible' : ''}`}>
        <button className="unlock-prompt__cancel" onClick={() => dismiss(() => onCancelRef.current())}>취소</button>
        <button
          className={`unlock-prompt__confirm${!canAfford ? ' unlock-prompt__confirm--disabled' : ''}`}
          onClick={canAfford ? () => dismiss(() => onConfirmRef.current()) : undefined}
          disabled={!canAfford}
        >
          {canAfford ? `₩${cost.toLocaleString()} 해금` : '자산 부족'}
        </button>
      </div>
    </div>
  )
}
