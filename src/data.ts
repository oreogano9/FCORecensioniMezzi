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
]
