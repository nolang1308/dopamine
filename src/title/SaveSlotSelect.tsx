import { useEffect, useState } from 'react'
import './SaveSlotSelect.scss'
import { loadAllSlots, deleteSave, type SaveData, SLOT_COUNT } from '../save'

interface Props {
  onSelect: (slot: number, existing: SaveData | null) => void
  onBack: () => void
}

function formatDate(ts: number) {
  const d = new Date(ts)
  return `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
}

function formatGameTime(gs: number) {
  const totalHours = Math.floor(gs / 3600)
  const day  = Math.floor(totalHours / 24) + 1
  const hour = totalHours % 24
  const min  = Math.floor((gs % 3600) / 60)
  const period = hour < 12 ? '오전' : '오후'
  const h = hour % 12 === 0 ? 12 : hour % 12
  return `${day}일차 ${period} ${h}:${String(min).padStart(2, '0')}`
}

export default function SaveSlotSelect({ onSelect, onBack }: Props) {
  const [slots, setSlots] = useState<(SaveData | null)[]>(Array(SLOT_COUNT).fill(null))
  const [loaded, setLoaded] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState<number | null>(null)
  const [gameOverModal, setGameOverModal] = useState<number | null>(null)
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    loadAllSlots().then(data => {
      setSlots(data)
      setLoaded(true)
      requestAnimationFrame(() => setVisible(true))
    })
  }, [])

  async function handleDelete(e: React.MouseEvent, slot: number) {
    e.stopPropagation()
    if (confirmDelete === slot) {
      await deleteSave(slot)
      setSlots(prev => prev.map((s, i) => i === slot - 1 ? null : s))
      setConfirmDelete(null)
    } else {
      setConfirmDelete(slot)
    }
  }

  async function handleGameOverNewGame(slot: number) {
    await deleteSave(slot)
    setSlots(prev => prev.map((s, i) => i === slot - 1 ? null : s))
    setGameOverModal(null)
    onSelect(slot, null)
  }

  return (
    <div className={`slot-select${visible ? ' slot-select--visible' : ''}`}>
      <h2 className="slot-select__title">슬롯 선택</h2>
      <div className="slot-select__slots">
        {Array.from({ length: SLOT_COUNT }, (_, i) => {
          const slot = i + 1
          const save = slots[i]
          const isGameOver = !!save?.gameOver
          return (
            <div
              key={slot}
              className={`slot-select__slot${save ? ' slot-select__slot--used' : ' slot-select__slot--empty'}${isGameOver ? ' slot-select__slot--gameover' : ''}${!loaded ? ' slot-select__slot--loading' : ''}`}
              onClick={() => {
                if (!loaded) return
                if (isGameOver) { setGameOverModal(slot); return }
                onSelect(slot, save)
              }}
            >
              <span className="slot-select__slot-num">SLOT {slot}</span>
              {save ? (
                <div className="slot-select__slot-info">
                  <span className="slot-select__slot-gametime">{formatGameTime(save.totalGameSeconds)}</span>
                  <span className="slot-select__slot-assets">₩{save.assets.toLocaleString()}</span>
                  <span className="slot-select__slot-bond">친밀도 {save.bond}%</span>
                  <span className="slot-select__slot-savedat">{formatDate(save.savedAt)}</span>
                </div>
              ) : (
                <span className="slot-select__slot-new">새 게임</span>
              )}
              {isGameOver && (
                <div className="slot-select__gameover-stamp">딸이 아빠를 찾지 않습니다.</div>
              )}
              {save && !isGameOver && (
                <button
                  className={`slot-select__delete${confirmDelete === slot ? ' slot-select__delete--confirm' : ''}`}
                  onClick={e => handleDelete(e, slot)}
                >
                  {confirmDelete === slot ? '확인' : '삭제'}
                </button>
              )}
            </div>
          )
        })}
      </div>
      <button className="slot-select__back" onClick={onBack}>← 뒤로</button>

      {gameOverModal !== null && (
        <div className="slot-select__modal-backdrop" onClick={() => setGameOverModal(null)}>
          <div className="slot-select__modal" onClick={e => e.stopPropagation()}>
            <p className="slot-select__modal-text">
              딸이 아빠를 찾지 않습니다.<br />
              이 슬롯은 더 이상 이어할 수 없습니다.<br />
              기존 데이터를 삭제하고 새 게임을 시작하시겠습니까?
            </p>
            <div className="slot-select__modal-btns">
              <button className="slot-select__modal-btn slot-select__modal-btn--confirm" onClick={() => handleGameOverNewGame(gameOverModal)}>새 게임 시작</button>
              <button className="slot-select__modal-btn slot-select__modal-btn--cancel" onClick={() => setGameOverModal(null)}>취소</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
