import { get, put } from '@vercel/blob'

const DATA_PATH = 'fco-recensioni-trattorini/tractors.json'
const ADMIN_PIN = process.env.ADMIN_PIN ?? '2408'

const seedTractors = [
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

function hasStorageConfig() {
  return Boolean(process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID)
}

function compareTractorCodes(first, second) {
  const firstNumber = Number(first.code.match(/\d+/)?.[0] ?? Number.MAX_SAFE_INTEGER)
  const secondNumber = Number(second.code.match(/\d+/)?.[0] ?? Number.MAX_SAFE_INTEGER)

  if (firstNumber !== secondNumber) return firstNumber - secondNumber
  return first.code.localeCompare(second.code)
}

function mergeSeedTractors(tractors) {
  const tractorsByCode = new Map(tractors.map((tractor) => [tractor.code, tractor]))

  for (const seedTractor of seedTractors) {
    if (!tractorsByCode.has(seedTractor.code)) {
      tractorsByCode.set(seedTractor.code, seedTractor)
    }
  }

  return Array.from(tractorsByCode.values()).sort(compareTractorCodes)
}

async function readRequestBody(request) {
  if (request.body && typeof request.body === 'object') return request.body
  if (typeof request.body === 'string') return JSON.parse(request.body)

  const chunks = []
  for await (const chunk of request) {
    chunks.push(chunk)
  }

  const raw = Buffer.concat(chunks).toString('utf8')
  return raw ? JSON.parse(raw) : {}
}

async function streamToText(stream) {
  const reader = stream.getReader()
  const chunks = []

  while (true) {
    const { done, value } = await reader.read()
    if (done) break
    chunks.push(value)
  }

  return Buffer.concat(chunks).toString('utf8')
}

async function loadTractors() {
  const result = await get(DATA_PATH, { access: 'public' })
  if (!result || result.statusCode !== 200) return seedTractors

  const text = await streamToText(result.stream)
  return mergeSeedTractors(JSON.parse(text))
}

async function saveTractors(tractors) {
  await put(DATA_PATH, JSON.stringify(tractors), {
    access: 'public',
    allowOverwrite: true,
    contentType: 'application/json; charset=utf-8',
    cacheControlMaxAge: 60,
  })
}

function createTractor(tractors, code) {
  const normalizedCode = String(code ?? '').trim().toUpperCase()
  if (!normalizedCode) return tractors
  if (tractors.some((tractor) => tractor.code === normalizedCode)) return tractors

  return [
    {
      code: normalizedCode,
      speed: 3,
      battery: 'media',
      loudness: 2,
      mirrors: { sx: 'warning', centro: 'warning', dx: 'warning' },
      flaws: [],
      images: [],
      reviews: [],
    },
    ...tractors,
  ]
}

function addReview(tractors, code, review) {
  const normalizedCode = String(code ?? '').trim().toUpperCase()
  const text = String(review?.text ?? '').trim()
  if (!normalizedCode || !text) return tractors

  const author = String(review?.author ?? '').trim() || 'Anonimo'
  const rating = Math.min(5, Math.max(1, Number(review?.rating ?? 3)))

  return tractors.map((tractor) =>
    tractor.code === normalizedCode
      ? {
          ...tractor,
          reviews: [
            {
              id: crypto.randomUUID(),
              author,
              text,
              rating,
              status: 'in_attesa',
            },
            ...tractor.reviews,
          ],
        }
      : tractor,
  )
}

function addImages(tractors, code, images) {
  const normalizedCode = String(code ?? '').trim().toUpperCase()
  const nextImages = Array.isArray(images) ? images.filter((image) => typeof image === 'string').slice(0, 4) : []
  if (!normalizedCode || nextImages.length === 0) return tractors

  return tractors.map((tractor) =>
    tractor.code === normalizedCode
      ? { ...tractor, images: [...nextImages, ...tractor.images].slice(0, 8) }
      : tractor,
  )
}

function moderate(tractors, reviewId, action) {
  return tractors.map((tractor) => ({
    ...tractor,
    reviews: tractor.reviews
      .map((review) =>
        review.id === reviewId && action === 'approve' ? { ...review, status: 'approvata' } : review,
      )
      .filter((review) => review.id !== reviewId || action !== 'delete'),
  }))
}

export default async function handler(request, response) {
  if (!hasStorageConfig()) {
    return response
      .status(501)
      .json({ error: 'Configura Vercel Blob con BLOB_READ_WRITE_TOKEN per usare l’archivio condiviso.' })
  }

  try {
    if (request.method === 'GET') {
      return response.status(200).json({ tractors: await loadTractors() })
    }

    if (request.method !== 'POST') {
      response.setHeader('allow', 'GET, POST')
      return response.status(405).json({ error: 'Metodo non consentito' })
    }

    const body = await readRequestBody(request)
    let tractors = await loadTractors()

    if (body.action === 'createTractor') {
      tractors = createTractor(tractors, body.code)
    } else if (body.action === 'addReview') {
      tractors = addReview(tractors, body.code, body.review)
    } else if (body.action === 'addImages') {
      tractors = addImages(tractors, body.code, body.images)
    } else if (body.action === 'moderate') {
      if (body.pin !== ADMIN_PIN) return response.status(403).json({ error: 'Codice admin errato' })
      tractors = moderate(tractors, body.reviewId, body.moderation)
    } else {
      return response.status(400).json({ error: 'Azione non valida' })
    }

    await saveTractors(tractors)
    return response.status(200).json({ tractors })
  } catch (error) {
    return response.status(500).json({
      error: error instanceof Error ? error.message : 'Errore interno',
    })
  }
}
