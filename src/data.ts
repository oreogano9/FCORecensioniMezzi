export type BatteryLevel = 'corta' | 'media' | 'lunga'
export type MirrorState = 'ok' | 'warning' | 'danger'
export type ModerationStatus = 'approvata' | 'in_attesa'

export type Review = {
  id: string
  author: string
  text: string
  rating: number
  status: ModerationStatus
}

export type Tractor = {
  code: string
  speed: number
  battery: BatteryLevel
  loudness: number
  mirrors: {
    sx: MirrorState
    centro: MirrorState
    dx: MirrorState
  }
  flaws: string[]
  images: string[]
  reviews: Review[]
}

export const seedTractors: Tractor[] = [
  {
    code: 'AS01',
    speed: 4,
    battery: 'lunga',
    loudness: 2,
    mirrors: { sx: 'ok', centro: 'ok', dx: 'warning' },
    flaws: [],
    images: [],
    reviews: [
      {
        id: 'r-as01-1',
        author: 'Giulia',
        text: 'Fluido e stabile, buono per tratte lunghe sul piazzale.',
        rating: 4,
        status: 'approvata',
      },
    ],
  },
  {
    code: 'AS03',
    speed: 2,
    battery: 'corta',
    loudness: 3,
    mirrors: { sx: 'warning', centro: 'ok', dx: 'ok' },
    flaws: ['Accelerazione irregolare'],
    images: [],
    reviews: [
      {
        id: 'r-as03-1',
        author: 'Nico',
        text: 'Va bene solo per giri brevi, perde spinta quando e carico.',
        rating: 2,
        status: 'approvata',
      },
    ],
  },
  {
    code: 'AS05',
    speed: 3,
    battery: 'media',
    loudness: 4,
    mirrors: { sx: 'ok', centro: 'warning', dx: 'danger' },
    flaws: ['Freno a mano debole', 'Specchio destro instabile'],
    images: ['/trattorino-as05.png'],
    reviews: [
      {
        id: 'r-1',
        author: 'Marco',
        text: 'Parte sempre, ma dopo il secondo giro la batteria cala in fretta.',
        rating: 3,
        status: 'approvata',
      },
      {
        id: 'r-2',
        author: 'Luca',
        text: 'Molto rumoroso sul piazzale, evitare nei turni lunghi.',
        rating: 2,
        status: 'in_attesa',
      },
    ],
  },
  {
    code: 'AS07',
    speed: 5,
    battery: 'media',
    loudness: 1,
    mirrors: { sx: 'ok', centro: 'ok', dx: 'ok' },
    flaws: [],
    images: [],
    reviews: [
      {
        id: 'r-as07-1',
        author: 'Sara',
        text: 'Il migliore del gruppo, silenzioso e pronto subito.',
        rating: 5,
        status: 'approvata',
      },
    ],
  },
  {
    code: 'AS12',
    speed: 3,
    battery: 'media',
    loudness: 5,
    mirrors: { sx: 'danger', centro: 'warning', dx: 'warning' },
    flaws: ['Specchio sinistro mancante', 'Rumore anomalo in sterzata'],
    images: [],
    reviews: [
      {
        id: 'r-as12-1',
        author: 'Alessandro',
        text: 'Da usare con attenzione: vibra molto ed e troppo rumoroso.',
        rating: 2,
        status: 'approvata',
      },
    ],
  },
]
