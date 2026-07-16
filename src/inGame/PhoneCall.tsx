import { useEffect, useRef, useState } from 'react'
import './PhoneCall.scss'

const TIMEOUT_SECS = 10

interface Scenario {
  text: string
  yes: string
  no: string
  min: number
  max: number
  sayYes?: string // yes 선택 후 딸의 응답
  sayNo?: string  // no 선택 후 딸의 응답
}

const SCENARIOS: Scenario[] = [
  { text: '아빠 나 오늘 준비물 사야하는데 ...',          yes: '그래 알겠어~',               no: '그.. 엄마한테 말해볼래?',     min: 10000, max: 50000, sayYes: '고마워 아빠~ 사서 학교 가야지!',                      sayNo: '엄마도 아빠보고 말하라던데... 알겠어...' },
  { text: '아빠~ 친구들이랑 분식집 가도 돼?',            yes: '그래, 맛있는 거 먹어!',       no: '분식집은 다음에 가면 안될까?', min:  5000, max: 15000, sayYes: '야호~ 고마워 아빠! 이따 봐요!',                        sayNo: '응... 알겠어. 다음에 가자...' },
  { text: '아빠 나 새 운동화 너무 갖고 싶어...',         yes: '사줄게! 같이 보러 가자',      no: '있는 거 신으면 안 돼?',       min: 50000, max:150000, sayYes: '진짜?! 야호~ 아빠 최고야!',                           sayNo: '응... 알겠어. 조금만 더 신어볼게.' },
  { text: '아빠 용돈 좀 올려주면 안돼...?',              yes: '그래, 이번 달부터 올려줄게!', no: '엄마랑 상의해볼게',           min: 10000, max: 30000, sayYes: '아빠 최고야~ 고마워! 끊을게.',                         sayNo: '응... 엄마한테도 얘기해줘...!' },
  { text: '아빠 나 미용실 가고 싶어, 보내줘',            yes: '그래그래, 예쁘게 잘라!',      no: '조금만 더 기르면 안 돼?',     min: 15000, max: 40000, sayYes: '응! 예쁘게 하고 올게~ 이따 봐요!',                     sayNo: '응... 알겠어. 조금 더 길러봐야겠다' },
  { text: '아빠~ 오늘 치킨 시켜도 돼?',                  yes: '뭐 먹고 싶어? 시켜줄게!',    no: '냉장고에 남은 음식 없어?',    min: 20000, max: 30000, sayYes: '야호! 후라이드로 시켜줘~ 고마워!',                     sayNo: '응... 냉장고 한번 봐볼게.' },
  { text: '아빠 친구 생일인데 선물 사야 해',              yes: '얼마 필요해? 줄게~',          no: '편지 써주는거 어떨까.?',      min: 20000, max: 50000, sayYes: '고마워 아빠! 친구가 엄청 좋아할 것 같아~',             sayNo: '응... 편지 써볼게. 선물은 내년에 줘야겠다' },
  { text: '아빠 책가방이 너무 낡았어, 새 거 사줘',        yes: '그래, 같이 보러 가자!',       no: '아직 쓸 만하잖아',            min: 30000, max: 80000, sayYes: '야호~ 갖고 싶은 거 있었는데! 이따 봐요!',              sayNo: '응... 알겠어. 조금 더 써볼게.' },
  { text: '아빠 학원 끝나고 편의점 들려도 돼?',           yes: '그럼, 먹고 싶은 거 사먹어!', no: '바로 집에 와야해',            min:  3000, max: 10000, sayYes: '고마워~ 금방 사고 집에 갈게!',                         sayNo: '응... 알겠어. 바로 갈게.' },
  { text: '아빠 소풍 가는데 용돈 좀 줘~',                yes: '얼마 필요해? 줄게!',          no: '도시락만 싸갈게',             min: 10000, max: 30000, sayYes: '고마워 아빠~ 재밌게 다녀올게!',                        sayNo: '응... 알겠어. 도시락이나 맛있는 거 싸줘.' },
  { text: '아빠 나 만화책 사도 돼?',                     yes: '그래, 사봐!',                 no: '도서관에서 빌려봐',           min:  5000, max: 20000, sayYes: '야호~ 빨리 사러 가야지! 고마워!',                      sayNo: '응... 도서관 가볼게. 사고 싶었는데...' },
  { text: '아빠 나 헤어핀 너무 예쁜 거 봤어...',         yes: '사줄게, 얼마야?',             no: '이미 많잖아',                 min:  3000, max: 15000, sayYes: '고마워 아빠~ 진짜 예쁜 거야!',                         sayNo: '응... 있는 거 할게. 그래도 진짜 예쁜데...' },
  { text: '아빠~ 떡볶이 먹고 싶어, 용돈 줘!',            yes: '그래, 맛있게 먹어!',          no: '저녁 다 돼가잖아',            min:  3000, max:  8000, sayYes: '야호~ 고마워! 친구랑 맛있게 먹고 올게!',               sayNo: '응... 알겠어. 저녁 맛있게 해줘~' },
  { text: '아빠 나 문화상품권 사줘, 책 사게',             yes: '공부하려고? 그래 줄게!',      no: '도서관 가면 되잖아',          min: 10000, max: 50000, sayYes: '고마워 아빠! 좋은 책 사서 열심히 읽을게~',             sayNo: '응... 도서관 가볼게. 빌리면 되겠다.' },
  { text: '아빠 핸드폰 케이스 바꾸고 싶어',              yes: '골라봐, 사줄게~',             no: '아직 멀쩡하잖아',             min: 10000, max: 30000, sayYes: '고마워~ 진짜 예쁜 거 골라야지!',                       sayNo: '응... 알겠어. 좀 더 써볼게.' },
  { text: '아빠 나 오늘 상 받았어! 외식하면 안 돼?',     yes: '우리 딸 최고! 나가자!',       no: '집에서 특별히 해줄게',        min: 30000, max: 80000, sayYes: '야호~ 파스타 먹고 싶어! 이따 봐요!',                   sayNo: '응! 그럼 맛있는 거 해줘~ 이따 봐요!' },
  { text: '아빠 필통이 망가졌어, 새 거 사줘',            yes: '그래, 내일 같이 사러 가자',   no: '테이프로 붙여쓰면 안 돼?',    min:  5000, max: 15000, sayYes: '고마워~ 예쁜 거 사고 싶었는데!',                       sayNo: '응... 테이프로 붙여볼게.' },
  { text: '아빠 나 줄넘기 잃어버렸어... 새로 사야 해',   yes: '알겠어, 사줄게',              no: '잘 찾아봐, 있을 거야',        min:  5000, max: 15000, sayYes: '고마워 아빠~ 다음엔 꼭 챙길게!',                       sayNo: '응... 다시 찾아볼게. 어디 있지...' },
  { text: '아빠~ 물통이 새서 새로 사야 해',              yes: '그래, 예쁜 거 사줄게!',       no: '당분간 일회용 쓰면 안 돼?',   min: 10000, max: 30000, sayYes: '야호~ 분홍색으로 사고 싶어! 고마워!',                  sayNo: '응... 일회용 쓸게.' },
  { text: '아빠 나 수학 학원 교재 사야 한대',            yes: '그래그래, 사야지!',           no: '선생님한테 빌려봐',           min: 15000, max: 40000, sayYes: '고마워 아빠! 이번엔 진짜 열심히 할게~',                sayNo: '응... 선생님한테 물어볼게.' },
  { text: '아빠 나 시험 망한 것 같아... 어떡해',         yes: '괜찮아, 다음엔 잘 할 거야!', no: '다음엔 좀 더 공부해야겠네',   min:     0, max:     0, sayYes: '응... 고마워 아빠. 다음엔 더 잘 할게.',                 sayNo: '응... 알겠어. 더 열심히 할게...' },
]

interface PhoneCallProps {
  visible: boolean
  assets: number
  onDismiss: () => void
  onOpen: () => void
  onAccept: (cost: number) => void
  onDecline: () => void
  onReject: () => void
  onMissed: () => void
}

type Phase = 'hidden' | 'in' | 'out'
type DialogPhase = 'main' | 'say'

export default function PhoneCall({ visible, assets, onDismiss, onOpen, onAccept, onDecline, onReject, onMissed }: PhoneCallProps) {
  const [phase, setPhase]               = useState<Phase>('hidden')
  const [answered, setAnswered]         = useState(false)
  const [displayText, setDisplayText]   = useState('')
  const [dialogPhase, setDialogPhase]   = useState<DialogPhase>('main')
  const [contentVisible, setContentVisible] = useState(true)
  const [sayText, setSayText]           = useState('')
  const [overlayVisible, setOverlayVisible] = useState(false)

  const costRef      = useRef(0)
  const scenarioRef  = useRef<Scenario>(SCENARIOS[0])
  const chosenSayRef = useRef('')  // yes/no 선택 시 해당 say 저장
  const barFillRef   = useRef<HTMLDivElement>(null)
  const onMissedRef  = useRef(onMissed);  onMissedRef.current  = onMissed
  const onDismissRef = useRef(onDismiss); onDismissRef.current = onDismiss

  useEffect(() => {
    if (visible) {
      scenarioRef.current = SCENARIOS[Math.floor(Math.random() * SCENARIOS.length)]
      setPhase('in')
      setDialogPhase('main')
      setContentVisible(true)
      setSayText('')
    }
  }, [visible])

  // 수신 대기 타이머
  useEffect(() => {
    if (phase !== 'in' || answered) return

    const startTime = performance.now()
    let rafId: number

    function tick() {
      const elapsed   = (performance.now() - startTime) / 1000
      const remaining = Math.max(0, TIMEOUT_SECS - elapsed)

      if (barFillRef.current) {
        barFillRef.current.style.width = `${(remaining / TIMEOUT_SECS) * 100}%`
      }

      if (remaining > 0) {
        rafId = requestAnimationFrame(tick)
      } else {
        onMissedRef.current()
        setPhase('out')
        setTimeout(() => { setPhase('hidden'); onDismissRef.current() }, 400)
      }
    }

    rafId = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(rafId)
  }, [phase, answered])

  // 딸 말 타이핑
  useEffect(() => {
    if (!answered) return
    const fullText = scenarioRef.current.text
    let i = 0
    const id = setInterval(() => {
      i++
      setDisplayText(fullText.slice(0, i))
      if (i >= fullText.length) clearInterval(id)
    }, 65)
    return () => clearInterval(id)
  }, [answered])

  // say 타이핑 + 자동 닫힘
  useEffect(() => {
    if (dialogPhase !== 'say') return
    const fullText = chosenSayRef.current
    if (!fullText) { dismiss(); return }

    let i = 0
    setSayText('')
    let dismissTimer: ReturnType<typeof setTimeout>

    const id = setInterval(() => {
      i++
      setSayText(fullText.slice(0, i))
      if (i >= fullText.length) {
        clearInterval(id)
        dismissTimer = setTimeout(() => dismiss(), 1800)
      }
    }, 65)

    return () => { clearInterval(id); clearTimeout(dismissTimer) }
  }, [dialogPhase])

  function handleAnswer() {
    if (phase !== 'in' || answered) return
    const { min, max } = scenarioRef.current
    const steps = Math.floor((max - min) / 1000)
    costRef.current = min + Math.floor(Math.random() * (steps + 1)) * 1000
    setAnswered(true)
    setDisplayText('')
    requestAnimationFrame(() => setOverlayVisible(true))
    onOpen()
  }

  function handleReject() {
    onReject()
    dismiss()
  }

  function handleAccept() {
    onAccept(costRef.current)
    afterChoice(scenarioRef.current.sayYes)
  }

  function handleDecline() {
    onDecline()
    afterChoice(scenarioRef.current.sayNo)
  }

  // 선택 후: say가 있으면 페이드 전환, 없으면 바로 닫기
  function afterChoice(say: string | undefined) {
    if (!say) { dismiss(); return }
    chosenSayRef.current = say
    setContentVisible(false)
    setTimeout(() => {
      setDialogPhase('say')
      setContentVisible(true)
    }, 220)
  }

  function dismiss() {
    setOverlayVisible(false)
    setTimeout(() => {
      setAnswered(false)
      setDialogPhase('main')
      setContentVisible(true)
      setSayText('')
      setPhase('out')
      setTimeout(() => { setPhase('hidden'); onDismiss() }, 400)
    }, 320)
  }

  if (phase === 'hidden') return null

  return (
    <>
      {answered && (
        <div className={`phone-call__overlay${overlayVisible ? ' phone-call__overlay--visible' : ''}`}>
          <div className="phone-call__dialog">
            <div className={`phone-call__dialog-content${contentVisible ? '' : ' phone-call__dialog-content--hidden'}`}>
              {dialogPhase === 'main' ? (
                <>
                  <p className="phone-call__caller">공주님</p>
                  <p className="phone-call__text">{displayText}<span className="phone-call__cursor">|</span></p>
                  <p className="phone-call__cost">- ₩{costRef.current.toLocaleString()}</p>
                  <div className="phone-call__buttons">
                    <button className="phone-call__btn phone-call__btn--yes" onClick={handleAccept} disabled={assets < costRef.current}>{scenarioRef.current.yes}</button>
                    <button className="phone-call__btn phone-call__btn--no"  onClick={handleDecline}>{scenarioRef.current.no}</button>
                  </div>
                </>
              ) : (
                <p className="phone-call__say">{sayText}<span className="phone-call__cursor">|</span></p>
              )}
            </div>
          </div>
        </div>
      )}

      {!answered && (
        <div className={`phone-call phone-call--${phase}`}>
          <div className="phone-call__card">
            <div className="phone-call__timer-bar">
              <div ref={barFillRef} className="phone-call__timer-fill" />
            </div>
            <div className="phone-call__card-body">
              <div className="phone-call__avatar" />
              <p className="phone-call__caller-name">공주님</p>
              <p className="phone-call__incoming">수신 전화</p>
              <div className="phone-call__actions">
                <button className="phone-call__action" onClick={handleAnswer}>
                  <div className="phone-call__action-circle phone-call__action-circle--accept">✓</div>
                  <span className="phone-call__action-label">받기</span>
                </button>
                <button className="phone-call__action" onClick={handleReject}>
                  <div className="phone-call__action-circle phone-call__action-circle--reject">✕</div>
                  <span className="phone-call__action-label">거절</span>
                </button>

              </div>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
