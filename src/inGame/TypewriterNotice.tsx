import { useEffect, useRef, useState } from 'react'
import './TypewriterNotice.scss'

const FADE_DURATION = 500

interface Props {
  text: string
  speed?: number
  onDone?: () => void
}

export default function TypewriterNotice({ text, speed = 28, onDone }: Props) {
  const [displayed, setDisplayed] = useState('')
  const [fading, setFading] = useState(false)
  const onDoneRef = useRef(onDone)
  useEffect(() => { onDoneRef.current = onDone })

  useEffect(() => {
    setDisplayed('')
    setFading(false)
    let i = 0
    const id = setInterval(() => {
      i++
      setDisplayed(text.slice(0, i))
      if (i >= text.length) {
        clearInterval(id)
        setTimeout(() => {
          setFading(true)
          setTimeout(() => onDoneRef.current?.(), FADE_DURATION)
        }, 1800)
      }
    }, speed)
    return () => clearInterval(id)
  }, [text, speed])

  return (
    <div className={`tw-notice${fading ? ' tw-notice--fading' : ''}`}>
      <span className="tw-notice__text">{displayed}</span>
    </div>
  )
}
