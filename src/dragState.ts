export interface FinderDragItem {
  name: string
  type: string
  size: string
  iconUrl: string
}

type DropHandler = (item: FinderDragItem) => void
type Listener = () => void

let _item: FinderDragItem | null = null
let _x = 0
let _y = 0
let _hoveredZone: Element | null = null

const _listeners = new Set<Listener>()
const _dropZones = new Map<Element, DropHandler>()

const notify = () => _listeners.forEach(fn => fn())

function getTopmostAt(x: number, y: number): Element | null {
  const overlay = document.querySelector('.drag-ghost__overlay') as HTMLElement | null
  if (overlay) overlay.style.pointerEvents = 'none'
  const el = document.elementFromPoint(x, y)
  if (overlay) overlay.style.pointerEvents = ''
  return el
}

function matchZone(el: Element | null): [Element, DropHandler] | null {
  if (!el) return null
  for (const [zone, handler] of _dropZones) {
    if (zone === el || zone.contains(el)) return [zone, handler]
  }
  return null
}

export const finderDrag = {
  start(item: FinderDragItem, x: number, y: number) {
    _item = item; _x = x; _y = y; _hoveredZone = null; notify()
  },
  move(x: number, y: number) {
    if (!_item) return
    _x = x; _y = y
    const match = matchZone(getTopmostAt(x, y))
    _hoveredZone = match ? match[0] : null
    notify()
  },
  end(x: number, y: number) {
    const item = _item
    _item = null; _hoveredZone = null; notify()
    if (!item) return
    const match = matchZone(getTopmostAt(x, y))
    if (match) match[1](item)
  },
  clear() { _item = null; _hoveredZone = null; notify() },
  isActive() { return _item !== null },
  item() { return _item },
  pos() { return { x: _x, y: _y } },
  isHovered(el: Element | null) { return el !== null && _hoveredZone === el },
  registerDropZone(el: Element, handler: DropHandler) {
    _dropZones.set(el, handler)
    return () => { _dropZones.delete(el) }
  },
  subscribe(fn: Listener) {
    _listeners.add(fn)
    return () => { _listeners.delete(fn) }
  },
}
