export type BatteryLevel = 'corta' | 'media' | 'lunga'
export type MirrorState = 'ok' | 'warning' | 'danger' | 'unknown'
export type ModerationStatus = 'approvata' | 'in_attesa'
export type SuggestionKind = 'velocita' | 'batteria' | 'rumore' | 'specchi' | 'difetto' | 'altro'

export type Review = {
  id: string
  author: string
  text: string
  rating: number
  status: ModerationStatus
  createdAt: string
}

export type Suggestion = {
  id: string
  author: string
  kind: SuggestionKind
  text: string
  status: ModerationStatus
  createdAt: string
}

export type TractorChange = {
  id: string
  message: string
  createdAt: string
}

export type Tractor = {
  code: string
  speed: number | null
  battery: BatteryLevel | null
  loudness: number | null
  mirrors: {
    sx: MirrorState
    centro: MirrorState
    dx: MirrorState
  }
  flaws: string[]
  images: string[]
  reviews: Review[]
  suggestions: Suggestion[]
  changes: TractorChange[]
}

export const seedTractors: Tractor[] = [
  {
    code: 'AS01',
    speed: 4,
    battery: 'lunga',
    loudness: 2,
    mirrors: { sx: 'ok', centro: 'ok', dx: 'warning' },
    flaws: [],
    images: ['/tractors/as01-01.jpg', '/tractors/as01-02.jpg', '/tractors/as01-03.jpg'],
    reviews: [
      {
        id: 'r-as01-1',
        author: 'Giulia',
        text: 'Fluido e stabile, buono per tratte lunghe sul piazzale.',
        rating: 4,
        status: 'approvata',
        createdAt: '2026-07-09T08:15:00.000Z',
      },
    ],
    suggestions: [],
    changes: [],
  },
  {
    code: 'AS03',
    speed: 2,
    battery: 'corta',
    loudness: 3,
    mirrors: { sx: 'warning', centro: 'ok', dx: 'ok' },
    flaws: ['Accelerazione irregolare'],
    images: ['/tractors/as03-01.jpg', '/tractors/as03-02.jpg', '/tractors/as03-03.jpg'],
    reviews: [
      {
        id: 'r-as03-1',
        author: 'Nico',
        text: 'Va bene solo per giri brevi, perde spinta quando e carico.',
        rating: 2,
        status: 'approvata',
        createdAt: '2026-07-08T14:30:00.000Z',
      },
    ],
    suggestions: [],
    changes: [],
  },
  {
    code: 'AS05',
    speed: 3,
    battery: 'media',
    loudness: 4,
    mirrors: { sx: 'ok', centro: 'warning', dx: 'danger' },
    flaws: ['Freno a mano debole', 'Specchio destro instabile'],
    images: ['/trattorino-as05.png', '/tractors/as05-01.jpg', '/tractors/as05-02.jpg', '/tractors/as05-03.jpg'],
    reviews: [
      {
        id: 'r-1',
        author: 'Marco',
        text: 'Parte sempre, ma dopo il secondo giro la batteria cala in fretta.',
        rating: 3,
        status: 'approvata',
        createdAt: '2026-07-09T11:20:00.000Z',
      },
      {
        id: 'r-2',
        author: 'Luca',
        text: 'Molto rumoroso sul piazzale, evitare nei turni lunghi.',
        rating: 2,
        status: 'in_attesa',
        createdAt: '2026-07-10T06:40:00.000Z',
      },
    ],
    suggestions: [],
    changes: [],
  },
  {
    code: 'AS07',
    speed: 5,
    battery: 'media',
    loudness: 1,
    mirrors: { sx: 'ok', centro: 'ok', dx: 'ok' },
    flaws: [],
    images: ['/tractors/as07-01.jpg', '/tractors/as01-03.jpg', '/tractors/as03-03.jpg'],
    reviews: [
      {
        id: 'r-as07-1',
        author: 'Sara',
        text: 'Il migliore del gruppo, silenzioso e pronto subito.',
        rating: 5,
        status: 'approvata',
        createdAt: '2026-07-10T04:20:00.000Z',
      },
    ],
    suggestions: [],
    changes: [],
  },
  {
    code: 'AS12',
    speed: 3,
    battery: 'media',
    loudness: 5,
    mirrors: { sx: 'danger', centro: 'warning', dx: 'warning' },
    flaws: ['Specchio sinistro mancante', 'Rumore anomalo in sterzata'],
    images: ['/tractors/as05-01.jpg', '/tractors/as03-02.jpg', '/tractors/as01-01.jpg'],
    reviews: [
      {
        id: 'r-as12-1',
        author: 'Alessandro',
        text: 'Da usare con attenzione: vibra molto ed e troppo rumoroso.',
        rating: 2,
        status: 'approvata',
        createdAt: '2026-07-07T18:05:00.000Z',
      },
    ],
    suggestions: [],
    changes: [],
  },
]
