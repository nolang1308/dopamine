import { useState, useEffect, useRef } from 'react'
import './BrowserApp.scss'
import { MARKET_ITEMS, toInventoryItem } from '../../data/items'
import type { MarketItem, InventoryItem } from '../../data/items'

function useFadeMount(show: boolean, duration = 260) {
  const [mounted, setMounted] = useState(show)
  const [visible, setVisible] = useState(false)
  useEffect(() => {
    if (show) {
      setMounted(true)
      const raf = requestAnimationFrame(() => requestAnimationFrame(() => setVisible(true)))
      return () => cancelAnimationFrame(raf)
    } else {
      setVisible(false)
      const t = setTimeout(() => setMounted(false), duration)
      return () => clearTimeout(t)
    }
  }, [show, duration])
  return { mounted, visible }
}

function DwModal({ show, onClose, children }: { show: boolean; onClose?: () => void; children: React.ReactNode }) {
  const { mounted, visible } = useFadeMount(show)
  if (!mounted) return null
  return (
    <div
      className={`dw-deposit-overlay${visible ? ' dw-deposit-overlay--visible' : ''}`}
      onClick={e => { if (e.target === e.currentTarget) onClose?.() }}
    >
      <div className={`dw-deposit${visible ? ' dw-deposit--visible' : ''}`}>
        {children}
      </div>
    </div>
  )
}

const HOME_URL = 'darknet://d4rkm4rket7xqzp2.onion'


const BOOT_LINES_BASE = [
  'Initializing ___ circuit...',
  'Establishing encrypted relay: ___ → ___ → ___ → ___',
  'Guard node handshake... OK',
  'Middle relay verified... OK',
  'Exit node confirmed... OK',
]

const SHORTCUTS = [
  { glyph: '⬡', label: 'Market' },
  { glyph: '◈', label: 'Finance' },
  { glyph: '▣', label: 'Documents' },
  { glyph: '◉', label: 'Hire' },
]

type View = 'newtab' | 'market'

interface Props {
  vpnOn: boolean
  assets: number
  darkwebBalance: number
  inventoryCount: number
  onDeposit: (amount: number) => void
  onPurchase: (item: InventoryItem) => void
}

export default function BrowserApp({ vpnOn, assets, darkwebBalance, inventoryCount, onDeposit, onPurchase }: Props) {
  const bootLines = [
    ...BOOT_LINES_BASE,
    vpnOn ? 'Identity masked. Welcome.' : 'Identity not masked.',
  ]
  const [bootIdx, setBootIdx]     = useState(0)
  const [connected, setConnected] = useState(false)
  const [blink, setBlink]         = useState(true)
  const [view, setView]           = useState<View>('newtab')
  const [url, setUrl]             = useState('')
  const [centerQuery, setCenterQuery] = useState('')
  const [latency, setLatency]     = useState(1204)
  const [depositModal, setDepositModal] = useState(false)
  const [depositInput, setDepositInput] = useState('')
  const [depositConfirm, setDepositConfirm] = useState(false)
  const [selectedCat, setSelectedCat] = useState<MarketItem | null>(null)
  const [buyConfirm, setBuyConfirm] = useState(false)
  const centerInputRef = useRef<HTMLInputElement>(null)

  const depositAmount = parseInt(depositInput.replace(/,/g, ''), 10) || 0
  const depositValid  = depositAmount > 0 && depositAmount <= assets

  useEffect(() => {
    if (bootIdx >= bootLines.length) {
      setTimeout(() => setConnected(true), 400)
      return
    }
    const t = setTimeout(() => setBootIdx(i => i + 1), 340)
    return () => clearTimeout(t)
  }, [bootIdx])

  useEffect(() => {
    const t = setInterval(() => setBlink(b => !b), 530)
    return () => clearInterval(t)
  }, [])

  useEffect(() => {
    const t = setInterval(() => {
      setLatency(Math.floor(Math.random() * 701) + 900)
    }, 1000)
    return () => clearInterval(t)
  }, [])

  function navigate(query: string) {
    const dest = query.trim() || HOME_URL
    setUrl(dest)
    setView('market')
  }

  // ── 부팅 화면 ──────────────────────────────────
  if (!connected) {
    return (
      <div className="dw-browser dw-browser--boot">
        <div className="dw-browser__boot-logo">
          <span className="dw-browser__boot-ring" />
          <span className="dw-browser__boot-ring dw-browser__boot-ring--2" />
          <span className="dw-browser__boot-ring dw-browser__boot-ring--3" />
        </div>
        <div className="dw-browser__boot-log">
          {bootLines.slice(0, bootIdx).map((line, i) => {
            const isLastLine = i === bootLines.length - 1
            const isWarning  = isLastLine && !vpnOn
            return (
              <p key={i} className={`dw-browser__boot-line${isWarning ? ' dw-browser__boot-line--warn' : ''}`}>
                <span className="dw-browser__boot-prompt">{'>'}</span> {line}
              </p>
            )
          })}
          {bootIdx < bootLines.length && (
            <p className="dw-browser__boot-line dw-browser__boot-line--active">
              <span className="dw-browser__boot-prompt">{'>'}</span>{' '}
              {blink ? '█' : ' '}
            </p>
          )}
        </div>
      </div>
    )
  }

  return (
    <div className="dw-browser">
      <div className="dw-browser__scanlines" />

      {/* ── 상단 툴바 ── */}
      <div className="dw-browser__toolbar">
        <span className="dw-browser__tor-badge">TOR</span>
        <div className="dw-browser__addr-wrap">
          <span className="dw-browser__addr-lock">⚿</span>
          <input
            className="dw-browser__addr-input"
            value={url}
            placeholder={view === 'newtab' ? 'darknet 주소 또는 검색어 입력' : ''}
            onChange={e => setUrl(e.target.value)}
            onKeyDown={e => { if (e.key === 'Enter') navigate(url) }}
            spellCheck={false}
          />
          {view === 'market' && (
            <button className="dw-browser__home-btn" onClick={() => { setView('newtab'); setUrl('') }}>⌂</button>
          )}
        </div>
        <span className="dw-browser__node-info">NODE: KR-7 · {latency.toLocaleString()}ms</span>
        <div className="dw-browser__wallet">
          <span className="dw-browser__wallet-bal">₩{darkwebBalance.toLocaleString()}</span>
          <button className="dw-browser__deposit-btn" onClick={() => { setDepositInput(''); setDepositModal(true) }}>
            입금
          </button>
        </div>
      </div>

      {/* ── 새 탭 (크롬 스타일) ── */}
      {view === 'newtab' && (
        <div className="dw-browser__newtab">
          <div className="dw-browser__nt-logo">
            DARK<span className="dw-browser__nt-logo-accent">NET</span>
            <span className="dw-browser__nt-cursor">{blink ? '|' : ' '}</span>
          </div>
          {/*<p className="dw-browser__nt-sub">Encrypted · Anonymous · Untraceable</p>*/}

          <div className="dw-browser__nt-search-wrap">
            <span className="dw-browser__nt-search-icon">⚿</span>
            <input
              ref={centerInputRef}
              className="dw-browser__nt-search"
              placeholder="주소 또는 검색어를 입력하세요"
              value={centerQuery}
              onChange={e => setCenterQuery(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter') navigate(centerQuery) }}
              autoFocus
              spellCheck={false}
            />
          </div>

          <div className="dw-browser__nt-shortcuts">
            {SHORTCUTS.map(s => (
              <button key={s.label} className="dw-browser__nt-shortcut" onClick={() => navigate(s.label)}>
                <span className="dw-browser__nt-shortcut-icon">{s.glyph}</span>
                <span className="dw-browser__nt-shortcut-label">{s.label}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* ── 마켓 본문 ── */}
      {view === 'market' && (
        <div className="dw-browser__body">
          <div className="dw-browser__alert">
            <span className="dw-browser__alert-icon">!</span>
            우리는 자유로움을 추구합니다. 고로 매우 자유롭습니다.
          </div>

          <div className="dw-browser__hero">
            <h1 className="dw-browser__site-name">DARKMARKET<span className="dw-browser__blink">{blink ? '_' : ' '}</span></h1>
            <p className="dw-browser__site-sub">안심하세요. 거래 기록은 절대 남지 않습니다.</p>
            {/*<div className="dw-browser__stats-row">*/}
            {/*  <span>🟢 온라인 판매자 <b>1,847</b></span>*/}
            {/*  <span>📦 오늘 거래 <b>₩2,340,000,000</b></span>*/}
            {/*  <span>XMR <b>₩312,000</b></span>*/}
            {/*  <span>BTC <b>₩89,234,000</b></span>*/}
            {/*</div>*/}
          </div>

          <div className="dw-browser__grid">
            {MARKET_ITEMS.map(cat => (
              <div key={cat.id} className="dw-browser__card" onClick={() => { setSelectedCat(cat); setBuyConfirm(false) }}>
                {cat.icon
                  ? <img src={cat.icon} className="dw-browser__card-icon" alt={cat.name} />
                  : <span className="dw-browser__card-glyph">{cat.glyph}</span>
                }
                <span className="dw-browser__card-name">{cat.name}</span>
                <span className="dw-browser__card-desc">{cat.desc}</span>
                <span className="dw-browser__card-price">₩{cat.price.toLocaleString()}</span>
              </div>
            ))}
          </div>

          {/*<div className="dw-browser__feed">*/}
          {/*  <p className="dw-browser__feed-title">// 최근 익명 거래</p>*/}
          {/*  {[*/}
          {/*    '사용자 [anon_8f3c] → 익스플로잇 패키지 구매 · ₩4,500,000',*/}
          {/*    '사용자 [shadow_x] → 위조 여권 KR 주문 완료',*/}
          {/*    '사용자 [null_ptr] → 자금 세탁 서비스 의뢰 · ₩12,000,000',*/}
          {/*    '사용자 [0xdeadbeef] → RAT 빌더 다운로드',*/}
          {/*  ].map((line, i) => (*/}
          {/*    <p key={i} className="dw-browser__feed-line">*/}
          {/*      <span className="dw-browser__feed-dot" /> {line}*/}
          {/*    </p>*/}
          {/*  ))}*/}
          {/*</div>*/}
        </div>
      )}

      {/* ── 구매 모달 ── */}
      <DwModal show={!!selectedCat && !buyConfirm} onClose={() => setSelectedCat(null)}>
        {selectedCat && <>
          <div className="dw-deposit__header">
            <div className="dw-deposit__header-label">// ITEM PURCHASE</div>
            <div className="dw-deposit__header-id">{selectedCat.glyph} {selectedCat.id.toUpperCase()}</div>
          </div>
          <div className="dw-deposit__body">
            <div className="dw-buy__item-card">
              {selectedCat.icon
                ? <img src={selectedCat.icon} className="dw-buy__item-icon" alt={selectedCat.name} />
                : <span className="dw-buy__item-glyph">{selectedCat.glyph}</span>
              }
              <div className="dw-buy__item-info">
                <span className="dw-buy__item-name">{selectedCat.name}</span>
                <span className="dw-buy__item-desc">{selectedCat.desc}</span>
              </div>
            </div>
            <div className="dw-deposit__row">
              <span className="dw-deposit__row-label">가격</span>
              <span className="dw-deposit__row-val">₩{selectedCat.price.toLocaleString()}</span>
            </div>
            <div className="dw-deposit__row">
              <span className="dw-deposit__row-label">다크웹 잔액</span>
              <span className={`dw-deposit__row-val${darkwebBalance < selectedCat.price ? ' dw-deposit__row-val--red' : ' dw-deposit__row-val--green'}`}>
                ₩{darkwebBalance.toLocaleString()}
              </span>
            </div>
            {inventoryCount >= 6 && <p className="dw-deposit__error">인벤토리가 가득 찼습니다.</p>}
            {darkwebBalance < selectedCat.price && inventoryCount < 6 && <p className="dw-deposit__error">다크웹 잔액이 부족합니다.</p>}
          </div>
          <div className="dw-deposit__actions">
            <button className="dw-deposit__btn dw-deposit__btn--cancel" onClick={() => setSelectedCat(null)}>취소</button>
            <button
              className={`dw-deposit__btn dw-deposit__btn--confirm${(darkwebBalance < selectedCat.price || inventoryCount >= 6) ? ' dw-deposit__btn--disabled' : ''}`}
              disabled={darkwebBalance < selectedCat.price || inventoryCount >= 6}
              onClick={() => setBuyConfirm(true)}
            >구매하기</button>
          </div>
        </>}
      </DwModal>

      {/* ── 구매 최종 확인 ── */}
      <DwModal show={!!selectedCat && buyConfirm} onClose={() => setBuyConfirm(false)}>
        {selectedCat && <>
          <div className="dw-deposit__header">
            <div className="dw-deposit__header-label">// CONFIRM PURCHASE</div>
          </div>
          <div className="dw-deposit__body">
            <p className="dw-deposit__confirm-text">
              {selectedCat.glyph} {selectedCat.name}<br />
              ₩{selectedCat.price.toLocaleString()} 을 지불합니다.
              <span className="dw-deposit__confirm-warn">거래 내역은 익명으로 처리됩니다.</span>
            </p>
          </div>
          <div className="dw-deposit__actions">
            <button className="dw-deposit__btn dw-deposit__btn--cancel" onClick={() => setBuyConfirm(false)}>취소</button>
            <button className="dw-deposit__btn dw-deposit__btn--confirm" onClick={() => {
              onPurchase(toInventoryItem(selectedCat))
              setSelectedCat(null)
              setBuyConfirm(false)
            }}>확인</button>
          </div>
        </>}
      </DwModal>

      {/* ── 입금 모달 ── */}
      <DwModal show={depositModal && !depositConfirm} onClose={() => setDepositModal(false)}>
        <div className="dw-deposit__header">
          <div className="dw-deposit__header-label">// DARKWALLET DEPOSIT</div>
        </div>
        <div className="dw-deposit__body">
          <div className="dw-deposit__row">
            <span className="dw-deposit__row-label">보유 자산</span>
            <span className="dw-deposit__row-val">₩{assets.toLocaleString()}</span>
          </div>
          <div className="dw-deposit__row">
            <span className="dw-deposit__row-label">다크웹 잔액</span>
            <span className="dw-deposit__row-val dw-deposit__row-val--green">₩{darkwebBalance.toLocaleString()}</span>
          </div>
          <div className="dw-deposit__input-wrap">
            <span className="dw-deposit__input-prefix">₩</span>
            <input
              className="dw-deposit__input"
              type="text"
              inputMode="numeric"
              placeholder="입금할 금액"
              value={depositInput}
              onChange={e => {
                const raw = e.target.value.replace(/[^0-9]/g, '')
                setDepositInput(raw ? Number(raw).toLocaleString() : '')
              }}
              autoFocus
              spellCheck={false}
            />
          </div>
          {depositAmount > assets && <p className="dw-deposit__error">보유 자산이 부족합니다.</p>}
          <div className="dw-deposit__warning">
            ⚠ 입금된 자산은 암호화 처리되어 영구 잠금됩니다.<br />
            다크웹에 한번 입금한 돈은 다시 돌려받을 수 없습니다.
          </div>
        </div>
        <div className="dw-deposit__actions">
          <button className="dw-deposit__btn dw-deposit__btn--cancel" onClick={() => setDepositModal(false)}>취소</button>
          <button
            className={`dw-deposit__btn dw-deposit__btn--confirm${!depositValid ? ' dw-deposit__btn--disabled' : ''}`}
            disabled={!depositValid}
            onClick={() => setDepositConfirm(true)}
          >입금하기</button>
        </div>
      </DwModal>

      {/* ── 입금 최종 확인 ── */}
      <DwModal show={depositConfirm} onClose={() => setDepositConfirm(false)}>
        <div className="dw-deposit__header">
          <div className="dw-deposit__header-label">// CONFIRM TRANSFER</div>
        </div>
        <div className="dw-deposit__body">
          <p className="dw-deposit__confirm-text">
            ₩{depositAmount.toLocaleString()} 을<br />
            다크웹 지갑으로 이체합니다.<br />
            <span className="dw-deposit__confirm-warn">이 작업은 되돌릴 수 없습니다.</span>
          </p>
        </div>
        <div className="dw-deposit__actions">
          <button className="dw-deposit__btn dw-deposit__btn--cancel" onClick={() => setDepositConfirm(false)}>취소</button>
          <button className="dw-deposit__btn dw-deposit__btn--confirm" onClick={() => {
            onDeposit(depositAmount)
            setDepositConfirm(false)
            setDepositModal(false)
            setDepositInput('')
          }}>확인</button>
        </div>
      </DwModal>
    </div>
  )
}
