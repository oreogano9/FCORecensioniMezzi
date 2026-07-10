import { get, put } from '@vercel/blob'
import { createHmac, timingSafeEqual } from 'node:crypto'

const DATA_PATH = 'fco-recensioni-trattorini/tractors.json'
const ADMIN_PIN = process.env.ADMIN_PIN ?? '2408'
const ADMIN_SESSION_SECRET = process.env.ADMIN_SESSION_SECRET ?? ADMIN_PIN

const seedTractors = [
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
  return [...tractors].sort(compareTractorCodes)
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
      suggestions: [],
      changes: [],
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
              createdAt: new Date().toISOString(),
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

function addSuggestion(tractors, code, suggestion) {
  const normalizedCode = String(code ?? '').trim().toUpperCase()
  const text = String(suggestion?.text ?? '').trim()
  const kinds = new Set(['velocita', 'batteria', 'rumore', 'specchi', 'difetto', 'altro'])
  const kind = kinds.has(suggestion?.kind) ? suggestion.kind : 'altro'
  if (!normalizedCode || !text) return tractors

  return tractors.map((tractor) =>
    tractor.code === normalizedCode
      ? {
          ...tractor,
          suggestions: [
            {
              id: crypto.randomUUID(),
              author: String(suggestion?.author ?? '').trim() || 'Anonimo',
              kind,
              text,
              status: 'in_attesa',
              createdAt: new Date().toISOString(),
            },
            ...(tractor.suggestions ?? []),
          ],
        }
      : tractor,
  )
}

function updateTractor(tractors, code, patch) {
  const normalizedCode = String(code ?? '').trim().toUpperCase()
  const validBattery = new Set(['corta', 'media', 'lunga'])
  const validMirror = new Set(['ok', 'warning', 'danger', 'unknown'])
  if (!normalizedCode || !patch || typeof patch !== 'object') return tractors

  return tractors.map((tractor) => {
    if (tractor.code !== normalizedCode) return tractor

    const next = { ...tractor }
    if (patch.speed === null) next.speed = null
    else if (Number.isInteger(patch.speed) && patch.speed >= 1 && patch.speed <= 5) next.speed = patch.speed
    if (patch.loudness === null) next.loudness = null
    else if (Number.isInteger(patch.loudness) && patch.loudness >= 1 && patch.loudness <= 5) next.loudness = patch.loudness
    if (patch.battery === null) next.battery = null
    else if (validBattery.has(patch.battery)) next.battery = patch.battery
    if (patch.mirrors && typeof patch.mirrors === 'object' && ['sx', 'centro', 'dx'].every((key) => validMirror.has(patch.mirrors[key]))) {
      next.mirrors = { sx: patch.mirrors.sx, centro: patch.mirrors.centro, dx: patch.mirrors.dx }
    }
    if (Array.isArray(patch.flaws)) next.flaws = patch.flaws.map((flaw) => String(flaw).trim()).filter(Boolean).slice(0, 12)
    const message = 'speed' in patch
      ? next.speed === null ? 'Velocita non indicata' : `Velocita impostata a ${next.speed}/5`
      : 'battery' in patch
        ? next.battery === null ? 'Batteria non indicata' : `Batteria impostata su ${next.battery}`
        : 'loudness' in patch
          ? next.loudness === null ? 'Rumore non indicato' : `Rumore impostato a ${next.loudness}/5`
          : 'mirrors' in patch
            ? 'Stato specchietti aggiornato'
            : 'Problemi segnalati aggiornati'
    next.changes = [{ id: crypto.randomUUID(), message, createdAt: new Date().toISOString() }, ...(tractor.changes ?? [])].slice(0, 30)
    return next
  })
}

function deleteTractor(tractors, code) {
  const normalizedCode = String(code ?? '').trim().toUpperCase()
  return tractors.filter((tractor) => tractor.code !== normalizedCode)
}

function deleteImage(tractors, code, index) {
  const normalizedCode = String(code ?? '').trim().toUpperCase()
  const imageIndex = Number(index)
  if (!normalizedCode || !Number.isInteger(imageIndex) || imageIndex < 0) return tractors
  return tractors.map((tractor) => tractor.code === normalizedCode ? { ...tractor, images: tractor.images.filter((_, currentIndex) => currentIndex !== imageIndex) } : tractor)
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

function moderateSuggestion(tractors, suggestionId, action) {
  return tractors.map((tractor) => ({
    ...tractor,
    suggestions: (tractor.suggestions ?? [])
      .map((suggestion) =>
        suggestion.id === suggestionId && action === 'approve' ? { ...suggestion, status: 'approvata' } : suggestion,
      )
      .filter((suggestion) => suggestion.id !== suggestionId || action !== 'delete'),
  }))
}

function signAdminSession(payload) {
  return createHmac('sha256', ADMIN_SESSION_SECRET).update(payload).digest('base64url')
}

function createAdminSession() {
  const payload = Buffer.from(JSON.stringify({ exp: Date.now() + 8 * 60 * 60 * 1000 })).toString('base64url')
  return `${payload}.${signAdminSession(payload)}`
}

function hasValidAdminSession(token) {
  if (typeof token !== 'string') return false
  const [payload, signature] = token.split('.')
  if (!payload || !signature) return false
  const expected = signAdminSession(payload)
  const signatureBuffer = Buffer.from(signature)
  const expectedBuffer = Buffer.from(expected)
  if (signatureBuffer.length !== expectedBuffer.length || !timingSafeEqual(signatureBuffer, expectedBuffer)) return false

  try {
    return Number(JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')).exp) > Date.now()
  } catch {
    return false
  }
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

    if (body.action === 'adminLogin') {
      if (String(body.pin ?? '') !== ADMIN_PIN) return response.status(403).json({ error: 'Codice admin errato' })
      return response.status(200).json({ adminToken: createAdminSession() })
    }

    let tractors = await loadTractors()

    if (body.action === 'createTractor') {
      tractors = createTractor(tractors, body.code)
    } else if (body.action === 'addReview') {
      tractors = addReview(tractors, body.code, body.review)
    } else if (body.action === 'addImages') {
      tractors = addImages(tractors, body.code, body.images)
    } else if (body.action === 'addSuggestion') {
      tractors = addSuggestion(tractors, body.code, body.suggestion)
    } else if (body.action === 'moderate') {
      if (!hasValidAdminSession(body.adminToken)) return response.status(403).json({ error: 'Sessione admin scaduta. Inserisci di nuovo il codice.' })
      tractors = moderate(tractors, body.reviewId, body.moderation)
    } else if (body.action === 'moderateSuggestion') {
      if (!hasValidAdminSession(body.adminToken)) return response.status(403).json({ error: 'Sessione admin scaduta. Inserisci di nuovo il codice.' })
      tractors = moderateSuggestion(tractors, body.suggestionId, body.moderation)
    } else if (body.action === 'updateTractor') {
      tractors = updateTractor(tractors, body.code, body.patch)
    } else if (body.action === 'deleteTractor') {
      if (!hasValidAdminSession(body.adminToken)) return response.status(403).json({ error: 'Sessione admin scaduta. Inserisci di nuovo il codice.' })
      tractors = deleteTractor(tractors, body.code)
    } else if (body.action === 'deleteImage') {
      if (!hasValidAdminSession(body.adminToken)) return response.status(403).json({ error: 'Sessione admin scaduta. Inserisci di nuovo il codice.' })
      tractors = deleteImage(tractors, body.code, body.index)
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
