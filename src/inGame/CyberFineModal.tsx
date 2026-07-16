import { useRef } from 'react'
import './CyberFineModal.scss'

interface Props {
  amount: number
  assets: number
  gameTime: string
  visible: boolean
  onPay: () => void
  onDefer: () => void
}

export default function CyberFineModal({ amount, assets, gameTime, visible, onPay, onDefer }: Props) {
  const docNo = useRef(`CYBER-${String(Math.floor(Math.random() * 90000) + 10000)}`).current

  return (
    <div className={`cf-overlay${visible ? ' cf-overlay--visible' : ''}`}>
      <div className={`cf${visible ? ' cf--visible' : ''}`}>

        <div className="cf__header">
          <div className="cf__org-top">경찰청</div>
          <div className="cf__title">벌금 부과 고지서</div>
          <div className="cf__org-sub">사이버수사대 / CYBER INVESTIGATION DIVISION</div>
        </div>

        <div className="cf__body">
          <p className="cf__intro">
            귀하는 아래와 같은 위반 사항으로 적발되었으며, 관련 법령에 따라 벌금을 부과합니다.
          </p>

          <table className="cf__table">
            <tbody>
              <tr>
                <td className="cf__table-key">위반 내용</td>
                <td className="cf__table-val">불법 다크웹 무단 접속</td>
              </tr>
              <tr>
                <td className="cf__table-key">접속 경로</td>
                <td className="cf__table-val">미인증 비보호 네트워크 경유</td>
              </tr>
              <tr>
                <td className="cf__table-key">적발 일시</td>
                <td className="cf__table-val">{gameTime}</td>
              </tr>
              <tr>
                <td className="cf__table-key">근거 법령</td>
                <td className="cf__table-val">정보통신망법 제48조, 제71조</td>
              </tr>
              <tr>
                <td className="cf__table-key">문서 번호</td>
                <td className="cf__table-val">{docNo}</td>
              </tr>
            </tbody>
          </table>

          <div className="cf__amount-box">
            <span className="cf__amount-label">부과 벌금액<br/>(최소 300,000 ~ 보유자산의 50%)</span>
            <span className="cf__amount-value">₩{amount.toLocaleString()}</span>
          </div>

          <p className="cf__warning">
            납부 기한 내 미납 시 가산금 2%가 추가 부과됩니다.
          </p>
        </div>

        <div className="cf__actions">
          <button
            className={`cf__btn cf__btn--pay${assets < amount ? ' cf__btn--disabled' : ''}`}
            onClick={onPay}
            disabled={assets < amount}
          >
            죄송합니다. 다음부터 그러지 않겠습니다.
          </button>
          {assets < amount && (
            <p className="cf__short">보유자산이 부족합니다. 나중에 납부하세요.</p>
          )}
          <button className="cf__btn cf__btn--defer" onClick={onDefer}>
            지금은 돈이 없는데.. 다음에 내면 안될까요?
          </button>
        </div>
      </div>
    </div>
  )
}
