import { useEffect, useRef, useState } from 'react'
import Orb from '../intro/Orb'
import './Tutorial.scss'

const ORB_SIZE  = 130
const CHAR_SPEED = 32  // 타자 속도 (ms/char)

// ── 튜토리얼 단계 (이 배열만 수정하면 됨) ─────────────────────
interface Step {
  selector: string
  text: string
  orbSide: 'right' | 'left' | 'above' | 'below' | 'center'
  pad?: number
  panelToOpen?: string  // 이 단계 진입 시 클릭해서 열 탭 selector
}

const STEPS: Step[] = [
  {
    selector: '.header__assets',
    text: '현재 보유하고 있는 모든 자산입니다.\n자유롭게 사용하실 수 있습니다.',
    orbSide: 'below',
    pad: 10,
  },
  {
    selector: '.header__time',
    text: '게임 내 시각입니다.\n밤이 되면 수면을 취하세요.',
    orbSide: 'below',
    pad: 10,
  },
  {
    selector: '.bond-bar',
    text: '딸과의 친밀도입니다.\n친밀도가 높을수록 좋은 결말을 맞이할 수 있습니다.',
    orbSide: 'right',
    pad: 8,
  },
  {
    selector: '.fatigue-bar',
    text: '피로도입니다. 높아질수록 집중력이 떨어집니다.\n충분한 수면으로 관리하세요.',
    orbSide: 'right',
    pad: 8,
  },
  {
    selector: '.emp-panel',
    text: '직원 패널입니다.\n직원을 고용하면 자동으로 수익을 올려줍니다.',
    orbSide: 'right',
    pad: 8,
  },
  {
    selector: '.inv-panel',
    text: '인벤토리입니다.\n아이템을 보관하고 언제든지 사용할 수 있습니다.',
    orbSide: 'right',
    pad: 8,
    panelToOpen: '.inv-panel__tab',
  },
  {
    selector: '.fav-panel',
    text: '즐겨찾기입니다.\n자산을 늘릴 수 있는 앱들을 해금할 수 있습니다.',
    orbSide: 'left',
    pad: 8,
    panelToOpen: '.fav-panel__tab',
  },
  {
    selector: 'bottom-strip',
    text: '바탕화면의 아이콘들입니다.\n더블클릭하면 다양한 앱을 실행할 수 있습니다.',
    orbSide: 'above',
    pad: 0,
  },
]
// ──────────────────────────────────────────────────────────────

interface Props {
  onComplete: () => void
}

function getOrbPos(rect: DOMRect, side: Step['orbSide']) {
  const gap = 14
  switch (side) {
    case 'right':  return { x: rect.right + gap,                          y: rect.top + rect.height / 2 - ORB_SIZE / 2 }
    case 'left':   return { x: rect.left - ORB_SIZE - gap,                y: rect.top + rect.height / 2 - ORB_SIZE / 2 }
    case 'above':  return { x: rect.left + rect.width / 2 - ORB_SIZE / 2, y: rect.top - ORB_SIZE - gap }
    case 'below':  return { x: rect.left + rect.width / 2 - ORB_SIZE / 2, y: rect.bottom + gap }
    case 'center': return { x: rect.left + rect.width / 2 - ORB_SIZE / 2, y: rect.top + rect.height / 2 - ORB_SIZE / 2 }
  }
}

export default function Tutorial({ onComplete }: Props) {
  const [stepIdx, setStepIdx]         = useState(0)
  const [spotlight, setSpotlight]     = useState<{ x: number; y: number; w: number; h: number } | null>(null)
  const [orbPos, setOrbPos]           = useState({ x: window.innerWidth / 2 - ORB_SIZE / 2, y: window.innerHeight / 2 - ORB_SIZE / 2 })
  const [orbVisible, setOrbVisible]   = useState(false)
  const [textVisible, setTextVisible] = useState(false)
  const [displayedText, setDisplayedText] = useState('')
  const [typingDone, setTypingDone]   = useState(false)
  const [leaving, setLeaving]         = useState(false)
  const [coverOut, setCoverOut]       = useState(false)  // 진입 시 흰 커버 페이드 아웃

  const onCompleteRef      = useRef(onComplete)
  onCompleteRef.current    = onComplete
  const advancingRef       = useRef(false)
  const openedPanelTabRef  = useRef<string | null>(null)
  const panelTimerRef      = useRef<ReturnType<typeof setTimeout> | null>(null)

  // 패널을 열고 애니메이션 완료 후 spotlight/orb 위치 설정, 텍스트 딜레이(ms) 반환
  function goToStep(idx: number): number {
    if (panelTimerRef.current) {
      clearTimeout(panelTimerRef.current)
      panelTimerRef.current = null
    }

    // 이전 단계에서 열린 패널 닫기
    if (openedPanelTabRef.current) {
      document.querySelector<HTMLElement>(openedPanelTabRef.current)?.click()
      openedPanelTabRef.current = null
    }

    const step = STEPS[idx]
    setTextVisible(false)
    setDisplayedText('')
    setTypingDone(false)

    if (step.panelToOpen) {
      // 탭 클릭 → 패널 열기
      document.querySelector<HTMLElement>(step.panelToOpen)?.click()
      openedPanelTabRef.current = step.panelToOpen

      // 패널 슬라이드 애니메이션(0.42s) 완료 후 spotlight 갱신
      panelTimerRef.current = setTimeout(() => {
        const el = document.querySelector(step.selector)
        if (!el) return
        const r   = el.getBoundingClientRect()
        const pad = step.pad ?? 8
        setSpotlight({ x: r.left - pad, y: r.top - pad, w: r.width + pad * 2, h: r.height + pad * 2 })
        setOrbPos(getOrbPos(r, step.orbSide))
      }, 460)

      return 1150  // 텍스트는 spotlight 설정 후 나오도록 더 길게
    }

    // 'bottom-strip': 화면 맨 아래 200px 전체를 고정 spotlight
    if (step.selector === 'bottom-strip') {
      const stripH = 200
      const r = new DOMRect(0, window.innerHeight - stripH, window.innerWidth, stripH)
      setSpotlight({ x: r.left, y: r.top, w: r.width, h: r.height })
      setOrbPos(getOrbPos(r, step.orbSide))
      return 700
    }

    const el = document.querySelector(step.selector)
    if (!el) return 700
    const r   = el.getBoundingClientRect()
    const pad = step.pad ?? 8
    setSpotlight({ x: r.left - pad, y: r.top - pad, w: r.width + pad * 2, h: r.height + pad * 2 })
    setOrbPos(getOrbPos(r, step.orbSide))
    return 700
  }

  // 마운트 — 흰 커버 페이드 아웃 (OrbIntro 밝은 화면에서 부드럽게 이어짐)
  useEffect(() => {
    const t = setTimeout(() => setCoverOut(true), 50)
    return () => clearTimeout(t)
  }, [])

  // 마운트 — orb fade-in 후 첫 스텝
  useEffect(() => {
    const t1 = setTimeout(() => setOrbVisible(true), 80)
    const t2 = setTimeout(() => goToStep(0), 200)
    const t3 = setTimeout(() => setTextVisible(true), 900)
    return () => {
      clearTimeout(t1); clearTimeout(t2); clearTimeout(t3)
      if (panelTimerRef.current) clearTimeout(panelTimerRef.current)
      if (openedPanelTabRef.current) {
        document.querySelector<HTMLElement>(openedPanelTabRef.current)?.click()
      }
    }
  }, [])

  // textVisible → 타이핑 시작
  useEffect(() => {
    if (!textVisible) return
    const fullText = STEPS[stepIdx].text
    setDisplayedText('')
    setTypingDone(false)
    let i = 0
    const id = setInterval(() => {
      i++
      setDisplayedText(fullText.slice(0, i))
      if (i >= fullText.length) {
        clearInterval(id)
        setTypingDone(true)
      }
    }, CHAR_SPEED)
    return () => clearInterval(id)
  }, [textVisible, stepIdx])

  function advance() {
    if (advancingRef.current || leaving) return
    advancingRef.current = true
    setTextVisible(false)

    setTimeout(() => {
      if (stepIdx >= STEPS.length - 1) {
        // 마지막 단계 완료 시 열린 패널 닫기
        if (openedPanelTabRef.current) {
          document.querySelector<HTMLElement>(openedPanelTabRef.current)?.click()
          openedPanelTabRef.current = null
        }
        setLeaving(true)
        setTimeout(() => onCompleteRef.current(), 650)
      } else {
        const next      = stepIdx + 1
        const textDelay = goToStep(next)
        setStepIdx(next)
        setTimeout(() => setTextVisible(true), textDelay)
        advancingRef.current = false
      }
    }, 250)
  }

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.code !== 'Space' && e.code !== 'Enter') return
      e.preventDefault()
      e.stopImmediatePropagation()
      if (!e.repeat) advance()
    }
    window.addEventListener('keydown', onKey, { capture: true })
    return () => window.removeEventListener('keydown', onKey, { capture: true })
  }, [stepIdx, leaving])

  // \n 기준으로 줄 분리
  const lines = displayedText.split('\n')

  return (
    <div
      className={`tutorial${leaving ? ' tutorial--leaving' : ''}`}
      onClick={advance}
    >
      {spotlight && (
        <div
          className="tutorial__spotlight"
          style={{ left: spotlight.x, top: spotlight.y, width: spotlight.w, height: spotlight.h }}
        />
      )}

      <div
        className={`tutorial__orb${orbVisible ? ' tutorial__orb--visible' : ''}`}
        style={{ left: orbPos.x, top: orbPos.y }}
      >
        <Orb hue={360} hoverIntensity={0} rotateOnHover={false} forceHoverState={false} />
      </div>

      {/* 텍스트 — 화면 정중앙 */}
      <div className={`tutorial__text${textVisible ? ' tutorial__text--visible' : ''}`}>
        {lines.map((line, i) => (
          <span key={i}>
            {line}
            {/* 마지막 줄 끝에 커서 */}
            {i === lines.length - 1 && !typingDone && (
              <span className="tutorial__cursor" />
            )}
            {i < lines.length - 1 && <br />}
          </span>
        ))}
      </div>

      <div className="tutorial__dots">
        {STEPS.map((_, i) => (
          <div
            key={i}
            className={`tutorial__dot${i === stepIdx ? ' tutorial__dot--active' : i < stepIdx ? ' tutorial__dot--done' : ''}`}
          />
        ))}
      </div>

      <p className="tutorial__hint">클릭하거나 스페이스바를 눌러 다음</p>

      {/* OrbIntro 밝은 화면에서 부드럽게 이어지는 흰 커버 */}
      <div className={`tutorial__cover${coverOut ? ' tutorial__cover--out' : ''}`} />
    </div>
  )
}
