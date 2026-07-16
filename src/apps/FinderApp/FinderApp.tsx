import { useMemo, useState, useEffect, useRef } from 'react'
import './FinderApp.scss'
import type { MailQuest, QuestFileType } from '../../inGame/mailQuest'
import folderIcon from '../../ImageAssets/folder_icon.png'
import fileIcon from '../../ImageAssets/file_icon.png'
import { finderDrag } from '../../dragState'

// ── 타입 ──────────────────────────────────────────────────────────
type FType = 'folder' | 'pdf' | 'doc' | 'txt' | 'image' | 'code' | 'audio' | 'app'

interface FsItem {
  id: string
  name: string
  type: FType
  size?: string
  childKey?: string
}

// ── 파일 시스템 (퀘스트 파일 제외 — 퀘스트 시 동적 주입) ─────────
const BASE_FS: Record<string, FsItem[]> = {
  home: [
    { id: 'docs',      name: '문서',     type: 'folder', childKey: 'docs'      },
    { id: 'downloads', name: '다운로드', type: 'folder', childKey: 'downloads' },
    { id: 'desktop',   name: '바탕화면', type: 'folder', childKey: 'desktop'   },
    { id: 'pictures',  name: '사진',     type: 'folder', childKey: 'pictures'  },
  ],
  docs: [],
  downloads: [
    { id: 'game', name: '게임.dmg', type: 'app', size: '4.2 GB' },
  ],
  desktop: [
    { id: 'project', name: '프로젝트', type: 'folder', childKey: 'project' },
  ],
  pictures: [],
  project: [
    { id: 'maintsx', name: 'main.tsx', type: 'code', size: '1.1 KB' },
    { id: 'scss',    name: 'App.scss', type: 'code', size: '2.3 KB' },
  ],
}

const FOLDER_LABEL: Record<string, string> = {
  home: '홈', docs: '문서', downloads: '다운로드',
  desktop: '바탕화면', pictures: '사진', project: '프로젝트',
}

const SIDEBAR = [
  { section: '즐겨찾기', items: [
    { key: 'home',      label: '홈'       },
    { key: 'docs',      label: '문서'     },
    { key: 'downloads', label: '다운로드' },
    { key: 'desktop',   label: '바탕화면' },
    { key: 'pictures',  label: '사진'     },
  ]},
  { section: '기기', items: [
    { key: 'home', label: '나의 컴퓨터' },
  ]},
]

function questTypeToFType(qt: QuestFileType): FType {
  return qt
}

// ── 아이콘 ────────────────────────────────────────────────────────
function FolderIcon() {
  return <img src={folderIcon} alt="folder" style={{ width: '100%', height: '100%', objectFit: 'contain' }} draggable={false} />
}

function GenericFileIcon() {
  return <img src={fileIcon} alt="file" style={{ width: '100%', height: '100%', objectFit: 'contain' }} draggable={false} />
}

function FileIcon({ type }: { type: FType }) {
  if (type === 'folder') return <FolderIcon />
  return <GenericFileIcon />
}

function SidebarIcon({ itemKey }: { itemKey: string }) {
  const colors: Record<string, string> = {
    home: '#4A90D9', docs: '#E74C3C', downloads: '#27AE60',
    desktop: '#8E44AD', pictures: '#E67E22',
  }
  const color = colors[itemKey] ?? '#7F8C8D'
  return (
    <span style={{
      display: 'inline-block',
      width: 10, height: 10,
      borderRadius: '50%',
      background: color,
      flexShrink: 0,
    }} />
  )
}

// ── 컴포넌트 ──────────────────────────────────────────────────────
const FINDER_DRAG_THRESHOLD = 5

function FinderApp({ visibleQuestFile }: { visibleQuestFile?: MailQuest | null }) {
  const [path, setPath] = useState<string[]>(['home'])
  const [selected, setSelected] = useState<string | null>(null)
  const dragPendingRef = useRef<{ item: Parameters<typeof finderDrag.start>[0]; startX: number; startY: number } | null>(null)

  useEffect(() => {
    function onMove(e: MouseEvent) {
      const p = dragPendingRef.current
      if (!p || finderDrag.isActive()) return
      if (Math.hypot(e.clientX - p.startX, e.clientY - p.startY) > FINDER_DRAG_THRESHOLD) {
        dragPendingRef.current = null
        finderDrag.start(p.item, e.clientX, e.clientY)
      }
    }
    function onUp() { dragPendingRef.current = null }
    window.addEventListener('mousemove', onMove)
    window.addEventListener('mouseup', onUp)
    return () => {
      window.removeEventListener('mousemove', onMove)
      window.removeEventListener('mouseup', onUp)
    }
  }, [])

  // 퀘스트 파일을 해당 폴더에 동적 주입
  const effectiveFS = useMemo(() => {
    if (!visibleQuestFile) return BASE_FS
    const { fileId, fileName, folderKey, fileType, fileSize } = visibleQuestFile
    const newItem: FsItem = {
      id: fileId,
      name: fileName,
      type: questTypeToFType(fileType),
      size: fileSize,
    }
    return {
      ...BASE_FS,
      [folderKey]: [...(BASE_FS[folderKey] ?? []), newItem],
    }
  }, [visibleQuestFile])

  const currentKey = path[path.length - 1]
  const items = effectiveFS[currentKey] ?? []
  const questFileId = visibleQuestFile?.fileId

  function openFolder(key: string) {
    setPath(p => [...p, key])
    setSelected(null)
  }

  function goToPathIndex(i: number) {
    setPath(p => p.slice(0, i + 1))
    setSelected(null)
  }

  function goToSidebar(key: string) {
    setPath([key])
    setSelected(null)
  }

  function handleDoubleClick(item: FsItem) {
    if (item.type === 'folder' && item.childKey) openFolder(item.childKey)
  }

  return (
    <div className="finder">
      {/* ── 툴바 ── */}
      <div className="finder__toolbar">
        <nav className="finder__breadcrumb">
          {path.map((key, i) => (
            <span key={i} style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
              {i > 0 && <span className="finder__crumb-sep">›</span>}
              <span
                className={`finder__crumb${i === path.length - 1 ? ' finder__crumb--active' : ''}`}
                onClick={() => goToPathIndex(i)}
              >
                {FOLDER_LABEL[key] ?? key}
              </span>
            </span>
          ))}
        </nav>
      </div>

      {/* ── 바디 ── */}
      <div className="finder__body">
        <aside className="finder__sidebar">
          {SIDEBAR.map(({ section, items: sItems }) => (
            <div key={section} className="finder__sidebar-section">
              <div className="finder__sidebar-title">{section}</div>
              {sItems.map(({ key, label }) => (
                <div
                  key={key + label}
                  className={`finder__sidebar-item${currentKey === key ? ' finder__sidebar-item--active' : ''}`}
                  onClick={() => goToSidebar(key)}
                >
                  <SidebarIcon itemKey={key} />
                  {label}
                </div>
              ))}
            </div>
          ))}
        </aside>

        <main className="finder__main">
          <div className="finder__grid">
            {items.map(item => (
              <div
                key={item.id}
                className={`finder__item${selected === item.id ? ' finder__item--selected' : ''}${item.id === questFileId ? ' finder__item--quest' : ''}`}
                onMouseDown={(e) => {
                  e.preventDefault()
                  dragPendingRef.current = {
                    item: {
                      name: item.name,
                      type: item.type,
                      size: item.size ?? '',
                      iconUrl: item.type === 'folder' ? folderIcon : fileIcon,
                    },
                    startX: e.clientX,
                    startY: e.clientY,
                  }
                }}
                onClick={() => setSelected(item.id)}
                onDoubleClick={() => handleDoubleClick(item)}
              >
                <div className="finder__item-icon">
                  <FileIcon type={item.type} />
                </div>
                <span className="finder__item-name">{item.name}</span>
              </div>
            ))}
          </div>
        </main>
      </div>

      {/* ── 상태바 ── */}
      <div className="finder__statusbar">
        {items.length}개 항목
        {selected && (() => {
          const it = items.find(i => i.id === selected)
          return it?.size ? `  ·  "${it.name}" — ${it.size}` : `  ·  "${it?.name}"`
        })()}
      </div>
    </div>
  )
}

export default FinderApp
