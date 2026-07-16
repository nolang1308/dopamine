export interface EndingStats {
  mailEarned: number
  employeeEarned: number
  baccaratEarned: number
  baccaratLost: number
  coinEarned: number
  coinLost: number
  diceEarned: number
  diceLost: number
  plinkoEarned: number
  plinkoLost: number
}

export interface EndingDef {
  id: string
  condition: (bond: number) => boolean
  title: string
  desc: string
  image?: string
}

export const LAST_DAY = 31

export const endings: EndingDef[] = [
  {
    id: 'ending_1',
    condition: (bond) => bond >= 100,
    title: '아빠 최고야.',
    desc: '세상에서 아빠같은 사람은 없을 거야.',
  },
  {
    id: 'ending_2',
    condition: (bond) => bond >= 90,
    title: '아빠는 좋은 아빠야',
    desc: '난 아빠 좋아. 항상 곁에 있어줘서 고마워.',
  },
  {
    id: 'ending_3',
    condition: (bond) => bond >= 80,
    title: '아빠, 보고 싶었어',
    desc: '많이 바빴지? 그래도 나 생각해줬잖아.',
  },
  {
    id: 'ending_4',
    condition: (bond) => bond >= 70,
    title: '아빠는 아빠야',
    desc: '예전 같진 않지만... 그래도 우리 아빠니까.',
  },
  {
    id: 'ending_5',
    condition: (bond) => bond >= 60,
    title: '이 정도면 됐어',
    desc: '아빠가 바쁜 거 알아. 그냥... 가끔 보고 싶을 뿐이야.',
  },
  {
    id: 'ending_6',
    condition: (bond) => bond >= 50,
    title: '우리, 좀 멀어졌나 봐',
    desc: '같은 집인데 왜 이렇게 어색하지.',
  },
  {
    id: 'ending_7',
    condition: (bond) => bond >= 40,
    title: '아빠한테 화가 나',
    desc: '돈이 그렇게 중요해? 나보다 중요해?',
  },
  {
    id: 'ending_8',
    condition: (bond) => bond >= 30,
    title: '나 아빠 안 닮을 거야',
    desc: '나는 커서 내 아이한테 이러지 않을 거야.',
  },
  {
    id: 'ending_9',
    condition: (bond) => bond >= 20,
    title: '아빠가 낯설어',
    desc: '우리 원래 이랬어? 기억이 잘 안 나.',
  },
  {
    id: 'ending_10',
    condition: (bond) => bond >= 10,
    title: '아빠가 싫어',
    desc: '그냥 다 싫어. 아빠도, 이 집도.',
  },
  {
    id: 'ending_11',
    condition: (bond) => bond >= 0,
    title: '아빠는 모르는 사람이야',
    desc: '같이 살았는데... 아빠가 누군지 모르겠어.',
  },
]

export function resolveEnding(bond: number): EndingDef | null {
  return endings.find(e => e.condition(bond)) ?? null
}
