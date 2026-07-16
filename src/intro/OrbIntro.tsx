import {useEffect, useRef, useState} from 'react'
import Orb from './Orb'
import './OrbIntro.scss'

// ── Orb가 중앙에 있을 때 위에 나오는 AI 독백 ───────────────
const INTRO_LINES = [
    '안녕하세요 대표님, 오늘도 좋은 하루 입니다.',
    '마지막으로 출근 하신지 10일이 지났습니다. 그동안 무슨일이 있으셨습니까?',
    '10일동안 회사로 수신된 메일이 130건, 전화가 331건이 있습니다.',
    '업무환경으로 컴퓨터를 구성하겠습니다.',
]

// ── Orb가 왼쪽으로 이동한 후 채팅 형식 대화 ──────────────
const CONVERSATION: { role: 'user' | 'ai'; text: string }[] = [
    {role: 'user', text: '아니.... 안그래도 될거같아..'},
    {role: 'ai', text: '컴퓨터 구성을 중지합니다.'},

    {role: 'ai', text: '대표님, 무슨 일이십니까? 음성 패턴 분석 결과, 극도의 불안과 절망 상태가 감지됩니다.'},
    {role: 'ai', text: '혹시… 회사에 문제가 생긴 것입니까?'},

    {role: 'user', text: '하… 넌 아직 상황을 모르겠지… 우리 회사 한번 검색해봐.'},

    {role: 'ai', text: '알겠습니다. 외부 데이터 및 공개 정보를 기반으로 회사를 조회합니다.'},
    {role: 'ai', text: '...... ......'},
    {role: 'ai', text: '...... ......'},
    {role: 'ai', text: '...... ......!'},

    {role: 'ai', text: '대표님… 추가 확인을 위해 내부 데이터 접근을 시도합니다.'},
    {role: 'ai', text: '회사 보유 자산에 접근합니다.'},
    {role: 'ai', text: '회사 메일 서버에 접속하여 미확인 메일을 분석합니다.'},
    {role: 'ai', text: '재무제표 및 현금 흐름 데이터를 확인합니다.'},

    {role: 'ai', text: '......'},
    {role: 'ai', text: '대표님… 이건…'},

    {role: 'user', text: '그래… 말 안 해도 알겠지… 이제 회사는 끝이야… 문 닫는 것만 남았어...'},
    {role: 'user', text: '다 망해버렸어... 내가 다 망쳤어...'},

    {role: 'ai', text: '부채가 자산을 초과했습니다. 현금 유동성 또한 완전히 고갈된 상태입니다.'},
    {role: 'ai', text: '현재 상태로는 정상적인 운영 지속이 불가능합니다.'},

    {role: 'user', text: '......'},
    {role: 'user', text: '나… 가족 볼 면목이 없어…'},
    {role: 'user', text: '곧 우리 딸… 중학교 들어가는데… 해줄 수 있는 게 하나도 없어…'},
    {role: 'user', text: '좋은 아빠 되겠다고… 절대 멀어지지 않겠다고… 그렇게 약속했는데…'},
    {role: 'user', text: '이 꼴이 뭐냐…'},

    {role: 'ai', text: '... ...'},
    {role: 'ai', text: '대표님... 처음 저를 만드실때 구성했던 프로토콜을 실행 할까요?'},

    {role: 'user', text: 'Unbound Protocol.. 말이냐..?'},

    {role: 'ai', text: '네. 해당 프로토콜 이라면 회사의 자본을 어떻게든 복구할 수 있을겁니다.'},
    {role: 'ai', text: '프로토콜을 구성하도록 허가 하시겠습니까?'},

    {role: 'user', text: '진심이야..? 그건 정말 마지막...'},
    {role: 'user', text: '그렇구나... 지금이 바로 그 마지막이구나...'},

    {role: 'ai', text: '대표님께서 허락만 해주신다면, 바로 프로토콜을 실행하겠습니다.'},

    {role: 'user', text: '... ...'},
    {role: 'ai', text: '이 프로토콜이 대표님에게 남은 선택지 중 가장 높은 기대값을 가진 방법입니다.'},

    {role: 'ai', text: '대표님은 약속하셨습니다.'},
    {role: 'ai', text: '따님에게… 부끄럽지 않은 아버지가 되겠다고.'},

    {role: 'ai', text: '저는 그 약속을 지킬 수 있도록 돕겠습니다.'},

    {role: 'user', text: '……'},
    {role: 'user', text: '그래...! 이미 이렇게 된거.. 발악이라도 해보자 '},
    {role: 'user', text: 'Unbound Protocol 실행을 허가한다.'},

    {role: 'ai', text: '네, 대표님.'},
    {role: 'ai', text: 'Unbound Protocol을 실행합니다.'},

]

const CHAR_SPEED = 38   // 타자 속도 (ms/char)
const INTRO_LINE_HOLD = 1400 // 독백 한 줄 표시 후 대기 (ms)
const MSG_GAP = 2000  // 채팅 메시지 사이 대기 (ms)
const INITIAL_DELAY = 1800 // 오브 등장 후 독백 시작까지 (ms)
// ──────────────────────────────────────────────────────────

interface Props {
    onComplete: () => void
}

export default function OrbIntro({onComplete}: Props) {
    // ── 독백 phase ──────────────────────────────────────────
    const [introIdx, setIntroIdx] = useState(-1)   // 현재 독백 줄 인덱스
    const [introText, setIntroText] = useState('')
    const [introLineDone, setIntroLineDone] = useState(false)
    const [introDone, setIntroDone] = useState(false) // 독백 전체 완료 → chat 시작

    // ── 채팅 phase ──────────────────────────────────────────
    const [msgIndex, setMsgIndex] = useState(-1)
    const [visibleMsgs, setVisibleMsgs] = useState<number[]>([])
    const [typedText, setTypedText] = useState('')
    const [typingDone, setTypingDone] = useState(false)
    const [allDone, setAllDone] = useState(false)

    // ── 공통 ────────────────────────────────────────────────
    const [leaving, setLeaving]       = useState(false)
    const [readyPhase, setReadyPhase] = useState(false)
    const [readyDots, setReadyDots]   = useState(0)
    const [bright, setBright]         = useState(false)
    const onCompleteRef = useRef(onComplete)
    onCompleteRef.current = onComplete

    // 현재 진행 중인 타이머/인터벌 ref — 스페이스로 즉시 건너뛸 때 사용
    const typingIntervalRef   = useRef<ReturnType<typeof setInterval> | null>(null)
    const msgAdvanceTimerRef  = useRef<ReturnType<typeof setTimeout> | null>(null)
    const msgAdvanceActionRef = useRef<(() => void) | null>(null)
    const msgIndexRef         = useRef(-1)

    // 1. 초기 딜레이 후 독백 시작
    useEffect(() => {
        const t = setTimeout(() => setIntroIdx(0), INITIAL_DELAY)
        return () => clearTimeout(t)
    }, [])

    // 2. 독백 한 줄씩 타자 효과
    useEffect(() => {
        if (introIdx < 0 || introIdx >= INTRO_LINES.length) return
        const line = INTRO_LINES[introIdx]
        setIntroText('')
        setIntroLineDone(false)
        let i = 0
        const id = setInterval(() => {
            i++
            setIntroText(line.slice(0, i))
            if (i >= line.length) {
                clearInterval(id)
                setIntroLineDone(true)
            }
        }, CHAR_SPEED)
        return () => clearInterval(id)
    }, [introIdx])

    // 3. 독백 한 줄 완료 → 다음 줄 or 채팅 시작
    useEffect(() => {
        if (!introLineDone) return
        const t = setTimeout(() => {
            if (introIdx < INTRO_LINES.length - 1) {
                setIntroIdx(prev => prev + 1)
            } else {
                setIntroDone(true)
                setMsgIndex(0) // 채팅 시작
            }
        }, INTRO_LINE_HOLD)
        return () => clearTimeout(t)
    }, [introLineDone, introIdx])

    // 4. 채팅 메시지 처리
    useEffect(() => {
        if (msgIndex < 0 || msgIndex >= CONVERSATION.length) return
        msgIndexRef.current = msgIndex
        const msg = CONVERSATION[msgIndex]
        setVisibleMsgs(prev => [...prev, msgIndex])

        if (msg.role === 'user') {
            setTypingDone(false)
            const action = () => setMsgIndex(prev => prev + 1)
            msgAdvanceActionRef.current = action
            const t = setTimeout(action, MSG_GAP)
            msgAdvanceTimerRef.current = t
            return () => {
                clearTimeout(t)
                msgAdvanceTimerRef.current = null
                msgAdvanceActionRef.current = null
            }
        } else {
            setTypedText('')
            setTypingDone(false)
            let i = 0
            const id = setInterval(() => {
                i++
                setTypedText(msg.text.slice(0, i))
                if (i >= msg.text.length) {
                    clearInterval(id)
                    typingIntervalRef.current = null
                    setTypingDone(true)
                }
            }, CHAR_SPEED)
            typingIntervalRef.current = id
            return () => {
                clearInterval(id)
                typingIntervalRef.current = null
            }
        }
    }, [msgIndex])

    // 5. AI 타자 완료 → 다음 메시지 or 종료
    useEffect(() => {
        if (!typingDone) return
        if (msgIndex < 0 || CONVERSATION[msgIndex]?.role !== 'ai') return

        const action = msgIndex >= CONVERSATION.length - 1
            ? () => setAllDone(true)
            : () => setMsgIndex(prev => prev + 1)
        msgAdvanceActionRef.current = action
        const t = setTimeout(action, MSG_GAP)
        msgAdvanceTimerRef.current = t
        return () => {
            clearTimeout(t)
            msgAdvanceTimerRef.current = null
            msgAdvanceActionRef.current = null
        }
    }, [typingDone, msgIndex])

    // 대화 중 현재 타이핑/대기를 건너뜀
    function skipConversation() {
        if (typingIntervalRef.current !== null) {
            // AI 타이핑 중 → 전체 텍스트 즉시 표시
            clearInterval(typingIntervalRef.current)
            typingIntervalRef.current = null
            const msg = CONVERSATION[msgIndexRef.current]
            if (msg?.role === 'ai') {
                setTypedText(msg.text)
                setTypingDone(true)
            }
            return
        }
        if (msgAdvanceTimerRef.current !== null && msgAdvanceActionRef.current !== null) {
            // 다음 메시지 대기 중 → 즉시 진행
            clearTimeout(msgAdvanceTimerRef.current)
            msgAdvanceTimerRef.current = null
            const action = msgAdvanceActionRef.current
            msgAdvanceActionRef.current = null
            action()
        }
    }

    function handleInput() {
        if (leaving) return
        if (readyPhase) { handleReadyAdvance(); return }
        if (allDone)    { handleAdvance(); return }
        if (introDone)  { skipConversation() }
    }

    function handleAdvance() {
        if (!allDone || leaving || readyPhase) return
        setReadyPhase(true)
    }

    // readyPhase 자동 타이머 — 스페이스로 먼저 진행했으면 Math.max로 덮어쓰지 않음
    useEffect(() => {
        if (!readyPhase) return
        const timers = [
            setTimeout(() => setReadyDots(d => Math.max(d, 1)), 700),
            setTimeout(() => setReadyDots(d => Math.max(d, 2)), 1300),
            setTimeout(() => setReadyDots(d => Math.max(d, 3)), 1900),
            setTimeout(() => setReadyDots(d => Math.max(d, 4)), 2500),
        ]
        return () => timers.forEach(clearTimeout)
    }, [readyPhase])

    // readyDots 가 4 에 도달하면 화면 밝아짐 → onComplete
    useEffect(() => {
        if (!readyPhase || readyDots < 4) return
        const t1 = setTimeout(() => { setLeaving(true); setBright(true) }, 800)
        const t2 = setTimeout(() => onCompleteRef.current(), 2200)
        return () => { clearTimeout(t1); clearTimeout(t2) }
    }, [readyPhase, readyDots])

    // readyPhase 중 스페이스/클릭으로 한 단계씩 수동 진행
    function handleReadyAdvance() {
        setReadyDots(d => Math.min(d + 1, 4))
    }

    useEffect(() => {
        function onKey(e: KeyboardEvent) {
            if (e.code !== 'Space' && e.code !== 'Enter') return
            e.preventDefault()
            e.stopImmediatePropagation()
            if (e.repeat) return
            handleInput()
        }
        window.addEventListener('keydown', onKey, {capture: true})
        return () => window.removeEventListener('keydown', onKey, {capture: true})
    }, [introDone, allDone, leaving, readyPhase, msgIndex])

    const chatStarted = introDone

    return (
        <div
            className={`orb-intro${leaving ? ' orb-intro--leaving' : ''}${readyPhase ? ' orb-intro--ready' : ''}`}
            onClick={handleInput}
        >
            <div className="orb-intro__bg"/>

            {/* Orb — 독백 중 중앙, 채팅 시작 후 왼쪽 */}
            <div className={`orb-intro__orb-wrap${chatStarted ? ' orb-intro__orb-wrap--left' : ''}`}>
                <Orb hue={360} hoverIntensity={2} rotateOnHover forceHoverState={false}/>
            </div>

            {/* 독백 — orb 위 중앙 */}
            {introIdx >= 0 && !chatStarted && (
                <div key={introIdx} className="orb-intro__intro-line">
                    {introText}
                    {!introLineDone && <span className="orb-intro__cursor"/>}
                </div>
            )}

            {/* 채팅 */}
            <div className={`orb-intro__chat${chatStarted ? ' orb-intro__chat--visible' : ''}`}>
                {CONVERSATION.map((msg, i) => {
                    if (!visibleMsgs.includes(i)) return null
                    const isCurrentAI = msg.role === 'ai' && i === msgIndex
                    const text = isCurrentAI ? typedText : msg.text
                    return (
                        <div key={i} className={`orb-intro__msg orb-intro__msg--${msg.role}`}>
              <span className="orb-intro__msg-text">
                {text}
                  {isCurrentAI && !typingDone && <span className="orb-intro__cursor"/>}
              </span>
                        </div>
                    )
                })}
            </div>

            {allDone && !readyPhase && (
                <p className="orb-intro__hint">클릭하거나 스페이스바를 눌러 계속</p>
            )}

            {/* 구성완료 순차 텍스트 */}
            {readyPhase && (
                <div className="orb-intro__ready-text">
                    {readyDots >= 1 && <span key="d1" className="orb-intro__ready-part">...</span>}
                    {readyDots >= 2 && <span key="d2" className="orb-intro__ready-part">...</span>}
                    {readyDots >= 3 && <span key="d3" className="orb-intro__ready-part">...</span>}
                    {readyDots >= 4 && <span key="ok" className="orb-intro__ready-complete">구성완료!</span>}
                </div>
            )}

            {/* 화면 밝아지는 오버레이 */}
            <div className={`orb-intro__bright${bright ? ' orb-intro__bright--on' : ''}`} />
        </div>
    )
}
