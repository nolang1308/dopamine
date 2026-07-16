import { useEffect, useRef, useState } from 'react'
import './MailQuestBar.scss'
import type { MailQuest } from './mailQuest'

const QUEST_SECS = 15

interface Props {
  visible: boolean
  quest: MailQuest | null
  completed: boolean
  onTimeout: () => void
}

export default function MailQuestBar({ visible, quest, completed, onTimeout }: Props) {
  const show         = visible && quest !== null
  const fillRef      = useRef<HTMLDivElement>(null)
  const onTimeoutRef = useRef(onTimeout)
  onTimeoutRef.current = onTimeout

  // 콘텐츠 페이드용 — showDone이 completed보다 살짝 늦게 바뀜
  const [rowVisible, setRowVisible] = useState(true)
  const [showDone,   setShowDone]   = useState(false)

  useEffect(() => {
    if (completed) {
      // fade out → swap → fade in
      setRowVisible(false)
      const t = setTimeout(() => {
        setShowDone(true)
        setRowVisible(true)
      }, 200)
      return () => clearTimeout(t)
    } else {
      setShowDone(false)
      setRowVisible(true)
    }
  }, [completed])

  // 퀘스트 바뀔 때마다 타이머 리셋, completed되면 초록 고정
  useEffect(() => {
    if (!quest) return

    if (completed) {
      if (fillRef.current) {
        fillRef.current.style.transition = 'width 0.35s ease'
        fillRef.current.style.width = '100%'
      }
      return
    }

    if (fillRef.current) {
      fillRef.current.style.transition = 'none'
      fillRef.current.style.width = '100%'
    }

    const startTime = performance.now()
    let rafId: number

    function tick() {
      const elapsed   = (performance.now() - startTime) / 1000
      const remaining = Math.max(0, QUEST_SECS - elapsed)
      if (fillRef.current) {
        fillRef.current.style.width = `${(remaining / QUEST_SECS) * 100}%`
      }
      if (remaining > 0) {
        rafId = requestAnimationFrame(tick)
      } else {
        onTimeoutRef.current()
      }
    }

    rafId = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(rafId)
  }, [quest, completed])

  return (
    <div className={`mail-quest-bar${show ? ' mail-quest-bar--visible' : ''}`}>
      {quest && (
        <div className={`mail-quest-bar__inner${showDone ? ' mail-quest-bar__inner--done' : ''}`}>
          <div className="mail-quest-bar__progress">
            <div
              ref={fillRef}
              className={`mail-quest-bar__progress-fill${showDone ? ' mail-quest-bar__progress-fill--done' : ''}`}
            />
          </div>
          <div className={`mail-quest-bar__row${rowVisible ? '' : ' mail-quest-bar__row--hidden'}`}>
            {showDone ? (
              <>
                <span className="mail-quest-bar__check">✓</span>
                <span className="mail-quest-bar__done-text">전송 완료!</span>
                <span className="mail-quest-bar__reward mail-quest-bar__reward--done">
                  +₩{quest.reward.toLocaleString()}
                </span>
              </>
            ) : (
              <>
                <span className="mail-quest-bar__path">{quest.folderPath}</span>
                <span className="mail-quest-bar__arrow">→</span>
                <span className="mail-quest-bar__email">{quest.targetEmail}</span>
                <span className="mail-quest-bar__sep" />
                <span className="mail-quest-bar__reward">+₩{quest.reward.toLocaleString()}</span>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
