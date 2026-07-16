import { useState, type PointerEvent, type CSSProperties } from 'react'
import './DesktopIcon.scss'
import Tooltip from '../Tooltip/Tooltip'

interface DesktopIconProps {
  imageUrl: string
  name: string
  tooltip?: string
  tooltipSpeed?: number
  tooltipDirection?: 'up' | 'down'
  style?: CSSProperties
  dragging?: boolean
  selected?: boolean
  locked?: boolean
  onDoubleClick?: () => void
  onPointerDown?: (e: PointerEvent<HTMLDivElement>) => void
}

function DesktopIcon({ imageUrl, name, tooltip, tooltipSpeed, tooltipDirection = 'up', style, dragging, selected, locked, onDoubleClick, onPointerDown }: DesktopIconProps) {
  const [hovered, setHovered] = useState(false)

  return (
    <div
      className={`desktop-icon${dragging ? ' desktop-icon--dragging' : ''}${selected ? ' desktop-icon--selected' : ''}${locked ? ' desktop-icon--locked' : ''}`}
      style={style}
      onPointerEnter={() => setHovered(true)}
      onPointerLeave={() => setHovered(false)}
      onDoubleClick={onDoubleClick}
      onPointerDown={onPointerDown}
    >
      {(tooltip || locked) && (
        <div className={[
          'desktop-icon__tooltip',
          tooltipDirection === 'down' ? 'desktop-icon__tooltip--below' : '',
          hovered ? 'desktop-icon__tooltip--visible' : '',
        ].filter(Boolean).join(' ')}>
          <Tooltip text={locked ? '해금이 필요합니다.' : tooltip!} visible={hovered} speed={tooltipSpeed} direction={tooltipDirection} />
        </div>
      )}
      <div className="desktop-icon__image-wrap">
        <img className="desktop-icon__image" src={imageUrl} alt={locked ? '???' : name} draggable={false} />
      </div>
      <span className="desktop-icon__name">{locked ? '해금필요' : name}</span>
    </div>
  )
}

export default DesktopIcon
