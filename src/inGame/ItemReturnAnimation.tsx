import { useEffect, useRef, useState } from 'react'
import './ItemReturnAnimation.scss'
import type { InventoryItem } from '../data/items'

type Phase = 'vibrate' | 'pop' | 'wipe'

interface Props {
  item: InventoryItem
  onComplete: () => void
}

export default function ItemReturnAnimation({ item, onComplete }: Props) {
  const [phase, setPhase] = useState<Phase>('vibrate')
  const onCompleteRef = useRef(onComplete)
  useEffect(() => { onCompleteRef.current = onComplete })

  useEffect(() => {
    const t = setTimeout(() => setPhase('pop'), 1100)
    return () => clearTimeout(t)
  }, [])

  useEffect(() => {
    if (phase === 'pop') {
      const t = setTimeout(() => setPhase('wipe'), 1420)
      return () => clearTimeout(t)
    }
    if (phase === 'wipe') {
      const t = setTimeout(() => onCompleteRef.current(), 620)
      return () => clearTimeout(t)
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase])

  return (
    <div className="item-return-overlay">
      <div className={`item-return-img item-return-img--${phase}`}>
        {item.icon
          ? <img src={item.icon} alt={item.name} />
          : <span className="item-return-glyph">{item.glyph}</span>
        }
      </div>
    </div>
  )
}
