import { useState, useRef, useCallback } from 'react'
import './App.scss'
import { time } from './time'
import Title from './title/Title'
import SaveSlotSelect from './title/SaveSlotSelect'
import Intro from './intro/Intro'
import OrbIntro from './intro/OrbIntro'
import Tutorial from './inGame/Tutorial'
import InGame from './inGame/InGame'
import EndingPage from './ending/EndingPage'
import GameOverScreen from './gameover/GameOverScreen'
import DragGhost from './components/DragGhost/DragGhost'
import type { SaveData } from './save'
import { endings, type EndingDef, type EndingStats } from './data/endings'
import type { LogEntry } from './data/logs'

type Screen = 'title' | 'slot-select' | 'intro' | 'ingame' | 'ending' | 'gameover'

function App() {
  const [screen, setScreen]         = useState<Screen>('title')
  const [orbOverlay, setOrbOverlay] = useState(false)
  const [tutorial, setTutorial]     = useState(false)
  const [overlayOpacity, setOverlayOpacity] = useState(0)
  const [whiteOpacity, setWhiteOpacity]     = useState(0)
  const pendingScreen       = useRef<Screen>('intro')
  const transitioning       = useRef(false)
  const whiteTransitioning  = useRef(false)
  const selectedSlot        = useRef<number>(1)
  const selectedSave        = useRef<SaveData | null>(null)
  const selectedEnding      = useRef<EndingDef | null>(null)
  const selectedStats       = useRef<EndingStats | null>(null)
  const selectedLogs        = useRef<LogEntry[]>([])
  const selectedUnlockedIds = useRef<string[]>([])

  const fadeTo = useCallback((target: Screen) => {
    if (transitioning.current) return
    transitioning.current = true
    pendingScreen.current = target
    setOverlayOpacity(1)
  }, [])

  function handleOverlayTransitionEnd(e: React.TransitionEvent<HTMLDivElement>) {
    if (e.propertyName !== 'opacity') return
    if (overlayOpacity === 1) {
      setScreen(pendingScreen.current)
      setOverlayOpacity(0)
    } else {
      transitioning.current = false
    }
  }

  function handleEnding(endingId: string, stats: EndingStats, logs: LogEntry[], unlockedIds: string[]) {
    if (whiteTransitioning.current) return
    const ending = endings.find(e => e.id === endingId)
    if (!ending) return
    selectedEnding.current      = ending
    selectedStats.current       = stats
    selectedLogs.current        = logs
    selectedUnlockedIds.current = unlockedIds
    whiteTransitioning.current  = true
    setWhiteOpacity(1)
  }

  function handleWhiteTransitionEnd(e: React.TransitionEvent<HTMLDivElement>) {
    if (e.propertyName !== 'opacity') return
    if (whiteOpacity === 1) {
      setScreen('ending')
      setWhiteOpacity(0)
    } else {
      whiteTransitioning.current = false
    }
  }

  function handleGameOver(stats: EndingStats, logs: LogEntry[], unlockedIds: string[]) {
    selectedStats.current       = stats
    selectedLogs.current        = logs
    selectedUnlockedIds.current = unlockedIds
    fadeTo('gameover')
  }

  function handleSlotSelect(slot: number, existing: SaveData | null) {
    selectedSlot.current = slot
    selectedSave.current = existing
    fadeTo(existing ? 'ingame' : 'intro')
  }

  function handleIntroComplete() {
    time.pause()
    setOrbOverlay(true)
    setScreen('ingame')
  }

  // OrbIntro 완료 → 튜토리얼 시작 (시간은 아직 정지)
  function handleOrbOverlayComplete() {
    setOrbOverlay(false)
    setTutorial(true)
  }

  // 튜토리얼 완료 → 게임 시간 재개
  function handleTutorialComplete() {
    setTutorial(false)
    time.resume()
  }

  return (
    <div className="app-root">
      {screen === 'title' && (
        <Title
          onStart={() => fadeTo('slot-select')}
          onQuit={() => window.close()}
        />
      )}
      {screen === 'slot-select' && (
        <SaveSlotSelect
          onSelect={handleSlotSelect}
          onBack={() => fadeTo('title')}
        />
      )}
      {screen === 'intro' && (
        <Intro onComplete={handleIntroComplete} />
      )}
      {screen === 'ingame' && (
        <InGame
          slot={selectedSlot.current}
          initialSave={selectedSave.current}
          onEnding={handleEnding}
          onGameOver={handleGameOver}
        />
      )}
      {screen === 'ending' && selectedEnding.current && (
        <EndingPage
          ending={selectedEnding.current}
          stats={selectedStats.current}
          logs={selectedLogs.current}
          unlockedIds={selectedUnlockedIds.current}
          onBackToTitle={() => fadeTo('title')}
        />
      )}
      {screen === 'gameover' && (
        <GameOverScreen
          stats={selectedStats.current}
          logs={selectedLogs.current}
          unlockedIds={selectedUnlockedIds.current}
          onComplete={() => fadeTo('title')}
        />
      )}

      {orbOverlay && <OrbIntro onComplete={handleOrbOverlayComplete} />}
      {tutorial    && <Tutorial onComplete={handleTutorialComplete} />}

      <DragGhost />

      <div
        className="app-root__overlay"
        style={{ opacity: overlayOpacity }}
        onTransitionEnd={handleOverlayTransitionEnd}
      />
      <div
        className="app-root__overlay--white"
        style={{ opacity: whiteOpacity }}
        onTransitionEnd={handleWhiteTransitionEnd}
      />
    </div>
  )
}

export default App
