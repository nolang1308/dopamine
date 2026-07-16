export type QuestFileType = 'pdf' | 'doc' | 'txt' | 'image' | 'code' | 'audio'

export interface MailQuest {
  fileId: string
  fileName: string
  folderPath: string   // 플로팅바 표시용
  folderKey: string    // FinderApp FS 키
  fileType: QuestFileType
  fileSize: string
  targetEmail: string
  reward: number
}

export const QUEST_POOL: MailQuest[] = [
  { fileId: 'resume',    fileName: '이력서.pdf',          folderPath: '문서/이력서.pdf',               folderKey: 'docs',     fileType: 'pdf',   fileSize: '2.4 MB', targetEmail: 'hr@company.kr',    reward: 5000 },
  { fileId: 'report',    fileName: '보고서.docx',         folderPath: '문서/보고서.docx',              folderKey: 'docs',     fileType: 'doc',   fileSize: '1.1 MB', targetEmail: 'manager@work.kr',  reward: 3000 },
  { fileId: 'budget',    fileName: '예산계획.xlsx',       folderPath: '문서/예산계획.xlsx',            folderKey: 'docs',     fileType: 'doc',   fileSize: '856 KB', targetEmail: 'cfo@corp.kr',      reward: 4000 },
  { fileId: 'notes',     fileName: '메모.txt',            folderPath: '문서/메모.txt',                 folderKey: 'docs',     fileType: 'txt',   fileSize: '12 KB',  targetEmail: 'team@office.kr',   reward: 1500 },
  { fileId: 'ss',        fileName: '스크린샷.png',        folderPath: '바탕화면/스크린샷.png',         folderKey: 'desktop',  fileType: 'image', fileSize: '1.8 MB', targetEmail: 'design@studio.kr', reward: 2000 },
  { fileId: 'wallpaper', fileName: '배경화면.jpg',        folderPath: '사진/배경화면.jpg',             folderKey: 'pictures', fileType: 'image', fileSize: '5.2 MB', targetEmail: 'media@agency.kr',  reward: 2500 },
  { fileId: 'photo1',    fileName: '사진_2024.jpg',       folderPath: '사진/사진_2024.jpg',            folderKey: 'pictures', fileType: 'image', fileSize: '3.1 MB', targetEmail: 'archive@photo.kr', reward: 1000 },
  { fileId: 'travel',    fileName: '여행.png',            folderPath: '사진/여행.png',                 folderKey: 'pictures', fileType: 'image', fileSize: '2.8 MB', targetEmail: 'travel@blog.kr',   reward: 1500 },
  { fileId: 'music',     fileName: '플레이리스트.mp3',    folderPath: '다운로드/플레이리스트.mp3',     folderKey: 'downloads',fileType: 'audio', fileSize: '8.4 MB', targetEmail: 'music@label.kr',   reward: 3500 },
  { fileId: 'src',       fileName: '소스코드.zip',        folderPath: '다운로드/소스코드.zip',         folderKey: 'downloads',fileType: 'doc',   fileSize: '24 MB',  targetEmail: 'backup@dev.kr',    reward: 3000 },
  { fileId: 'avatar',    fileName: '프로필.jpg',          folderPath: '사진/프로필.jpg',               folderKey: 'pictures', fileType: 'image', fileSize: '980 KB', targetEmail: 'profile@sns.kr',   reward: 1200 },
  { fileId: 'apptsx',    fileName: 'App.tsx',             folderPath: '바탕화면/프로젝트/App.tsx',     folderKey: 'project',  fileType: 'code',  fileSize: '4.2 KB', targetEmail: 'review@tech.kr',   reward: 4500 },
  { fileId: 'readme',    fileName: 'README.md',           folderPath: '바탕화면/프로젝트/README.md',   folderKey: 'project',  fileType: 'txt',   fileSize: '3.8 KB', targetEmail: 'dev@startup.kr',   reward: 2000 },
]

export function pickRandomQuest(): MailQuest {
  return { ...QUEST_POOL[Math.floor(Math.random() * QUEST_POOL.length)] }
}
