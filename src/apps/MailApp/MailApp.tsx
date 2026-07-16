import { useState, useEffect, useRef } from 'react'
import './MailApp.scss'
import type { MailQuest } from '../../inGame/mailQuest'
import { finderDrag } from '../../dragState'

interface MailAppProps {
  quest?: MailQuest | null
  onQuestComplete?: (reward: number) => void
}

interface Attachment {
  name: string
  sizeLabel: string
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function MailApp({ quest, onQuestComplete }: MailAppProps) {
  const [to, setTo]               = useState('')
  const [body, setBody]           = useState('')
  const [attachments, setAttachments] = useState<Attachment[]>([])
  const [dragOver, setDragOver]   = useState(false)
  const [sent, setSent]           = useState(false)
  const [wrongHint, setWrongHint] = useState(false)
  const [toError, setToError]     = useState('')
  const rootRef = useRef<HTMLDivElement>(null)

  // 드롭존 등록 — DragGhost의 오버레이 mouseup 시 자동 호출됨
  useEffect(() => {
    if (!rootRef.current) return
    return finderDrag.registerDropZone(rootRef.current, (item) => {
      setAttachments(prev => [...prev, { name: item.name, sizeLabel: item.size }])
      setDragOver(false)
    })
  }, [])

  // isHovered로 dragOver 실시간 반영 (문제 3, 4)
  useEffect(() => {
    return finderDrag.subscribe(() => {
      setDragOver(finderDrag.isHovered(rootRef.current))
    })
  }, [])

  function removeAttachment(index: number) {
    setAttachments(prev => prev.filter((_, i) => i !== index))
  }

  function validateTo(): boolean {
    const v = to.trim()
    if (!v) { setToError('받는 사람을 입력해주세요'); return false }
    if (!EMAIL_RE.test(v)) { setToError('올바른 이메일 형식이 아닙니다'); return false }
    setToError('')
    return true
  }

  function handleSend() {
    if (!validateTo()) return

    if (quest) {
      const emailMatch = to.trim().toLowerCase() === quest.targetEmail.toLowerCase()
      const fileMatch  = attachments.some(a => a.name === quest.fileName)

      if (emailMatch && fileMatch) {
        onQuestComplete?.(quest.reward)
        setSent(true)
        setTimeout(() => {
          setSent(false)
          setTo(''); setBody(''); setAttachments([])
        }, 1200)
        return
      }

      setWrongHint(true)
      setTimeout(() => setWrongHint(false), 2000)
      return
    }

    setSent(true)
    setTimeout(() => {
      setSent(false)
      setTo(''); setBody(''); setAttachments([])
    }, 1200)
  }

  const canSend = !sent

  return (
    <div
      ref={rootRef}
      className={`mail-app${dragOver ? ' mail-app--drag-over' : ''}`}
    >
      <div className={`mail-app__field${toError ? ' mail-app__field--error' : ''}`}>
        <span className="mail-app__field-label">받는 사람</span>
        <input
          className="mail-app__field-input"
          type="text"
          placeholder="이메일 주소"
          value={to}
          onChange={(e) => { setTo(e.target.value); if (toError) setToError('') }}
          onBlur={validateTo}
        />
        {toError && <span className="mail-app__field-error">{toError}</span>}
      </div>

      <div className="mail-app__body">
        <textarea
          className="mail-app__body-textarea"
          placeholder="내용을 입력하세요..."
          value={body}
          onChange={(e) => setBody(e.target.value)}
        />
      </div>

      {attachments.length > 0 && (
        <div className="mail-app__attachments">
          {attachments.map((att, i) => (
            <div key={i} className="mail-app__attachment">
              <span className="mail-app__attachment-icon">📎</span>
              <span className="mail-app__attachment-name">{att.name}</span>
              {att.sizeLabel && (
                <span className="mail-app__attachment-size">{att.sizeLabel}</span>
              )}
              <button
                className="mail-app__attachment-remove"
                onClick={() => removeAttachment(i)}
              >×</button>
            </div>
          ))}
        </div>
      )}

      <div className="mail-app__toolbar">
        {wrongHint && (
          <span className="mail-app__wrong-hint">
            받는 사람 또는 파일이 올바르지 않습니다
          </span>
        )}
        <button
          className={`mail-app__send-btn${sent ? ' mail-app__send-btn--sent' : ''}`}
          onClick={handleSend}
          disabled={!canSend}
        >
          {sent ? '전송됨 ✓' : '보내기'}
        </button>
      </div>

      {dragOver && (
        <div className="mail-app__drop-overlay">
          <div className="mail-app__drop-hint">
            <span>📎</span>
            <span>파일을 여기에 놓으세요</span>
          </div>
        </div>
      )}
    </div>
  )
}

export default MailApp
