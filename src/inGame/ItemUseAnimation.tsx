import React, { useEffect, useRef, useState } from 'react'
import './ItemUseAnimation.scss'
import type { InventoryItem } from '../data/items'

type Phase = 'vibrate' | 'pop' | 'fly'

interface Props {
  item: InventoryItem
  flyTarget: { x: number; y: number }
  onComplete: () => void
}

export default function ItemUseAnimation({ item, flyTarget, onComplete }: Props) {
  const [phase, setPhase]       = useState<Phase>('vibrate')
  const [flyStyle, setFlyStyle] = useState<React.CSSProperties>({})
  const onCompleteRef = useRef(onComplete)
  useEffect(() => { onCompleteRef.current = onComplete })

  // vibrate → pop
  useEffect(() => {
    const t = setTimeout(() => setPhase('pop'), 1800)
    return () => clearTimeout(t)
  }, [])

  // pop → fly
  useEffect(() => {
    if (phase !== 'pop') return
    const t = setTimeout(() => setPhase('fly'), 1440)
    return () => clearTimeout(t)
  }, [phase])

  // fly: 두 프레임 뒤에 목표 transform 적용
  useEffect(() => {
    if (phase !== 'fly') return
    let inner: number
    const outer = requestAnimationFrame(() => {
      inner = requestAnimationFrame(() => {
        const dx = flyTarget.x - window.innerWidth  / 2
        const dy = flyTarget.y - window.innerHeight / 2
        setFlyStyle({
          transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(0.2)`,
          opacity: 0,
        })
      })
    })
    const t = setTimeout(() => onCompleteRef.current(), 650)
    return () => {
      cancelAnimationFrame(outer)
      cancelAnimationFrame(inner)
      clearTimeout(t)
    }
  // onComplete는 ref로 관리하므로 deps에서 제외
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, flyTarget])

  return (
    <div className="item-use-overlay">
      <div
        className={`item-use-img item-use-img--${phase}`}
        style={phase === 'fly' ? flyStyle : undefined}
      >
        {item.icon
          ? <img src={item.icon} alt={item.name} />
          : <span className="item-use-glyph">{item.glyph}</span>
        }
      </div>
    </div>
  )
}
