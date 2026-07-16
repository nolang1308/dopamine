import { useEffect, useState } from 'react'
import './Tooltip.scss'

// 한 글자당 타이핑 속도 (ms) — 값이 작을수록 빠름
export const TOOLTIP_SPEED = 38

interface TooltipProps {
  text: string
  visible: boolean
  speed?: number
  direction?: 'up' | 'down' | 'left' | 'right'
}

export default function Tooltip({ text, visible, speed = TOOLTIP_SPEED, direction = 'up' }: TooltipProps) {
  const [displayed, setDisplayed] = useState('')

  useEffect(() => {
    if (!visible) {
      setDisplayed('')
      return
    }

    let i = 0
    setDisplayed('')
    let intervalId: ReturnType<typeof setInterval>

    const timeoutId = setTimeout(() => {
      intervalId = setInterval(() => {
        i++
        setDisplayed(text.slice(0, i))
        if (i >= text.length) clearInterval(intervalId)
      }, speed)
    }, 300)

    return () => {
      clearTimeout(timeoutId)
      clearInterval(intervalId)
    }
  }, [visible, text, speed])

  if (!displayed) return null

  return (
    <div className={`tooltip tooltip--${direction}`}>
      {displayed}
    </div>
  )
}
