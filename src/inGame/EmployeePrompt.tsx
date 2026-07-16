import { useEffect, useRef, useState } from 'react'
import './UnlockPrompt.scss'

interface Props {
  text: string
  confirmLabel: string
  canConfirm: boolean
  onConfirm: () => void
  onCancel: () => void
}

const SPEED = 22
const FADE_DURATION = 220

export default function EmployeePrompt({ text, confirmLabel, canConfirm, onConfirm, onCancel }: Props) {
  const [displayed, setDisplayed] = useState('')
  const [buttonsVisible, setButtonsVisible] = useState(false)
  const [fading, setFading] = useState(false)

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
          className={`unlock-prompt__confirm${!canConfirm ? ' unlock-prompt__confirm--disabled' : ''}`}
          onClick={canConfirm ? () => dismiss(() => onConfirmRef.current()) : undefined}
          disabled={!canConfirm}
        >
          {confirmLabel}
        </button>
      </div>
    </div>
  )
}
