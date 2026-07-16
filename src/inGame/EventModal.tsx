import './EventModal.scss'

interface EventModalProps {
  event: string
  cost: number
  assets: number
  onPay: () => void
  onDefer: () => void
}

function EventModal({ event, cost, assets, onPay, onDefer }: EventModalProps) {
  const canPay = assets >= cost
  return (
    <div className="event-modal-overlay">
      <div className="event-modal">
        <p className="event-modal__headline">
          오늘은 <strong>{event}</strong> 날 입니다
        </p>
        <p className="event-modal__sub">
          딸이 오늘의 {event}를<br />매우 기대하고 있습니다.
        </p>
        <p className="event-modal__cost">
          비용&nbsp;&nbsp;<span>₩{cost.toLocaleString()}</span>
        </p>
        {!canPay && (
          <p className="event-modal__error">보유자산이 부족합니다.</p>
        )}
        <div className="event-modal__actions">
          <button
              className={`event-modal__btn event-modal__btn--pay${!canPay ? ' event-modal__btn--disabled' : ''}`}
              disabled={!canPay}
              onClick={onPay}
          >
            예
          </button>
          <button className="event-modal__btn event-modal__btn--defer" onClick={onDefer}>
            아니오
          </button>

        </div>
      </div>
    </div>
  )
}

export default EventModal
