import './Title.scss'

interface Props {
  onStart: () => void
  onQuit: () => void
}

function Title({ onStart, onQuit }: Props) {
  return (
    <div className="title">
      <div className="title__content">
        <h1 className="title__name">도파민</h1>
        <p className="title__tagline">당신의 선택이 당신을 만든다</p>
        <div className="title__buttons">
          <button className="title__btn title__btn--start" onClick={onStart}>
            게임 시작
          </button>
          <button className="title__btn title__btn--quit" onClick={onQuit}>
            게임 종료
          </button>
        </div>
      </div>
    </div>
  )
}

export default Title
