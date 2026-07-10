import { useEffect, useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import { seedTractors } from './data'
import type { MirrorState, ModerationStatus, Tractor } from './data'
import './App.css'

const adminPin = import.meta.env.VITE_ADMIN_PIN ?? '2408'

const uid = () => crypto.randomUUID()

function getTimeTheme() {
  const hour = new Date().getHours()
  return hour >= 7 && hour < 19 ? 'day' : 'night'
}

function compareTractorCodes(first: Tractor, second: Tractor) {
  const firstNumber = Number(first.code.match(/\d+/)?.[0] ?? Number.MAX_SAFE_INTEGER)
  const secondNumber = Number(second.code.match(/\d+/)?.[0] ?? Number.MAX_SAFE_INTEGER)

  if (firstNumber !== secondNumber) return firstNumber - secondNumber
  return first.code.localeCompare(second.code)
}

function mergeSeedTractors(tractors: Tractor[]) {
  const tractorsByCode = new Map(tractors.map((tractor) => [tractor.code, tractor]))

  for (const seedTractor of seedTractors) {
    if (!tractorsByCode.has(seedTractor.code)) {
      tractorsByCode.set(seedTractor.code, seedTractor)
    }
  }

  return Array.from(tractorsByCode.values()).sort(compareTractorCodes)
}

function loadLocalTractors() {
  const stored = localStorage.getItem('fco-trattorini')
  if (!stored) return seedTractors

  try {
    return mergeSeedTractors(JSON.parse(stored) as Tractor[])
  } catch {
    return seedTractors
  }
}

function saveLocalTractors(tractors: Tractor[]) {
  localStorage.setItem('fco-trattorini', JSON.stringify(tractors))
}

async function fetchTractors() {
  const response = await fetch('/api/tractors')
  if (!response.ok) throw new Error('Archivio remoto non disponibile')
  const payload = (await response.json()) as { tractors: Tractor[] }
  return mergeSeedTractors(payload.tractors)
}

async function sendAction(body: unknown) {
  const response = await fetch('/api/tractors', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })

  if (!response.ok) throw new Error('Salvataggio remoto non disponibile')
  const payload = (await response.json()) as { tractors: Tractor[] }
  return payload.tractors
}

function DangerIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="danger-icon">
      <path d="M12 3 22 20H2L12 3Z" />
      <path d="M12 9v5" />
      <path d="M12 17h.01" />
    </svg>
  )
}

function AdminIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 3 19 6v5c0 4.8-2.9 8.1-7 10-4.1-1.9-7-5.2-7-10V6l7-3Z" />
      <path d="M9.5 12.2 11.2 14 15 9.8" />
    </svg>
  )
}

function MirrorIcon({ state, label }: { state: MirrorState; label: string }) {
  return (
    <span className={`mirror mirror-${state}`} aria-label={`${label}: ${state}`}>
      <svg viewBox="0 0 48 36" aria-hidden="true">
        <path d="M10 18h8" />
        <rect x="18" y="8" width="20" height="20" rx="6" />
      </svg>
      {label}
    </span>
  )
}

function RatingDots({ value, max = 5 }: { value: number; max?: number }) {
  return (
    <span className="dots" aria-label={`${value} su ${max}`}>
      {Array.from({ length: max }, (_, index) => (
        <span key={index} className={index < value ? 'dot dot-on' : 'dot'} />
      ))}
    </span>
  )
}

function RockerRating({
  value,
  label,
  tone = 'positive',
  max = 5,
}: {
  value: number
  label: string
  tone?: 'positive' | 'negative'
  max?: number
}) {
  return (
    <span className={`rocker rocker-${tone}`} aria-label={`${label}: ${value} su ${max}`}>
      {Array.from({ length: max }, (_, index) => (
        <span
          key={index}
          className={`rocker-step rocker-step-${index + 1}${index < value ? ' rocker-step-on' : ''}`}
        />
      ))}
    </span>
  )
}

function App() {
  const [tractors, setTractors] = useState<Tractor[]>(loadLocalTractors)
  const [query, setQuery] = useState('')
  const [adminOpen, setAdminOpen] = useState(false)
  const [pin, setPin] = useState('')
  const [isAdmin, setIsAdmin] = useState(false)
  const [toast, setToast] = useState('')

  useEffect(() => {
    const applyTimeTheme = () => {
      document.documentElement.dataset.theme = getTimeTheme()
    }

    applyTimeTheme()
    const interval = window.setInterval(applyTimeTheme, 60 * 1000)

    return () => {
      window.clearInterval(interval)
      delete document.documentElement.dataset.theme
    }
  }, [])

  useEffect(() => {
    let isActive = true

    fetchTractors()
      .then((remoteTractors) => {
        if (!isActive) return
        setTractors(remoteTractors)
        saveLocalTractors(remoteTractors)
      })
      .catch(() => {
        if (!isActive) return
        setTractors(loadLocalTractors())
      })

    return () => {
      isActive = false
    }
  }, [])

  const normalizedQuery = query.trim().toUpperCase()
  const sortedTractors = useMemo(() => [...tractors].sort(compareTractorCodes), [tractors])
  const selected = normalizedQuery ? tractors.find((tractor) => tractor.code === normalizedQuery) : undefined
  const isSearchHome = !normalizedQuery
  const pendingCount = tractors.reduce(
    (total, tractor) =>
      total + tractor.reviews.filter((review) => review.status === 'in_attesa').length,
    0,
  )

  const visibleReviews = useMemo(
    () => selected?.reviews.filter((review) => review.status === 'approvata') ?? [],
    [selected],
  )

  function updateLocalTractors(next: Tractor[]) {
    setTractors(next)
    saveLocalTractors(next)
  }

  function syncAction(body: unknown, fallback: Tractor[], message: string) {
    updateLocalTractors(fallback)
    setToast(message)

    sendAction(body)
      .then((remoteTractors) => {
        updateLocalTractors(remoteTractors)
      })
      .catch(() => {
        setToast(`${message} Salvato su questo dispositivo.`)
      })
  }

  function openTractor(code: string) {
    setQuery(code)
    window.requestAnimationFrame(() => {
      window.scrollTo({ top: 0, behavior: 'smooth' })
    })
  }

  function createTractor() {
    if (!normalizedQuery) return

    const nextTractor: Tractor = {
      code: normalizedQuery,
      speed: 3,
      battery: 'media',
      loudness: 2,
      mirrors: { sx: 'warning', centro: 'warning', dx: 'warning' },
      flaws: [],
      images: [],
      reviews: [],
    }

    syncAction(
      { action: 'createTractor', code: normalizedQuery },
      [nextTractor, ...tractors],
      `Scheda ${normalizedQuery} creata.`,
    )
  }

  function addReview(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!selected) return

    const form = new FormData(event.currentTarget)
    const text = String(form.get('text') ?? '').trim()
    const author = String(form.get('author') ?? '').trim() || 'Anonimo'
    const rating = Number(form.get('rating') ?? 3)

    if (!text) return

    const next = tractors.map((tractor) =>
      tractor.code === selected.code
        ? {
            ...tractor,
            reviews: [
              {
                id: uid(),
                author,
                text,
                rating,
                status: 'in_attesa' as ModerationStatus,
              },
              ...tractor.reviews,
            ],
          }
        : tractor,
    )

    syncAction(
      {
        action: 'addReview',
        code: selected.code,
        review: { author, text, rating },
      },
      next,
      'Recensione inviata in moderazione.',
    )
    event.currentTarget.reset()
  }

  function addImages(files: FileList | null) {
    if (!selected || !files?.length) return

    const readers = Array.from(files).slice(0, 4).map(
      (file) =>
        new Promise<string>((resolve) => {
          const reader = new FileReader()
          reader.onload = () => resolve(String(reader.result))
          reader.readAsDataURL(file)
        }),
    )

    Promise.all(readers).then((images) => {
      const next = tractors.map((tractor) =>
        tractor.code === selected.code
          ? { ...tractor, images: [...images, ...tractor.images].slice(0, 8) }
          : tractor,
      )

      syncAction(
        { action: 'addImages', code: selected.code, images },
        next,
        'Immagini aggiunte alla scheda.',
      )
    })
  }

  function moderate(reviewId: string, action: 'approve' | 'delete') {
    const next = tractors.map((tractor) => ({
      ...tractor,
      reviews: tractor.reviews
        .map((review) =>
          review.id === reviewId && action === 'approve'
            ? { ...review, status: 'approvata' as ModerationStatus }
            : review,
        )
        .filter((review) => review.id !== reviewId || action !== 'delete'),
    }))

    syncAction(
      { action: 'moderate', reviewId, moderation: action, pin: adminPin },
      next,
      action === 'approve' ? 'Recensione approvata.' : 'Recensione eliminata.',
    )
  }

  function unlockAdmin(event: FormEvent) {
    event.preventDefault()
    if (pin === adminPin) {
      setIsAdmin(true)
      setPin('')
      return
    }
    setToast('Codice admin errato.')
  }

  return (
    <main className="app-shell">
      <header className="topbar">
        <div>
          <p className="airport">FCO</p>
          <h1>Recensioni Trattorini</h1>
        </div>
        <button className="icon-button" type="button" onClick={() => setAdminOpen(true)} aria-label="Apri admin">
          <AdminIcon />
          {pendingCount > 0 && <span>{pendingCount}</span>}
        </button>
      </header>

      <section className={isSearchHome ? 'search-block search-home' : 'search-block'} aria-label="Cerca trattorino">
        <label htmlFor="tractor-search">Codice trattorino</label>
        <div className="search-row">
          <input
            id="tractor-search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="AS05"
            maxLength={6}
          />
          <button type="button" onClick={() => setQuery(normalizedQuery)}>
            Cerca
          </button>
        </div>
      </section>

      {isSearchHome ? (
        <section className="tractor-index" aria-label="Trattorini inseriti">
          {sortedTractors.map((tractor) => (
            <button
              key={tractor.code}
              className="tractor-index-row"
              type="button"
              onClick={() => openTractor(tractor.code)}
            >
              <span>
                {tractor.code}
                {tractor.flaws.length > 0 && <DangerIcon />}
              </span>
              <small>
                batteria {tractor.battery} / rumore {tractor.loudness}
              </small>
            </button>
          ))}
        </section>
      ) : selected ? (
        <>
          <section className="tractor-card" aria-labelledby="tractor-title">
            <div className="card-head">
              <div>
                <p className="label">Scheda mezzo</p>
                <h2 id="tractor-title">
                  {selected.code}
                  {selected.flaws.length > 0 && <DangerIcon />}
                </h2>
              </div>
              <span className={selected.flaws.length ? 'risk risk-high' : 'risk'}>
                {selected.flaws.length ? 'ATTENZIONE' : 'ok'}
              </span>
            </div>

            <div className="image-rail">
              {selected.images.length ? (
                selected.images.map((image, index) => (
                  <img key={`${image}-${index}`} src={image} alt={`Trattorino ${selected.code}`} />
                ))
              ) : (
                <div className="empty-image">Nessuna foto</div>
              )}
            </div>

            <label className="upload">
              <input type="file" accept="image/*" multiple onChange={(event) => addImages(event.target.files)} />
              Aggiungi foto
            </label>

            <div className="metrics">
              <div>
                <span className="metric-label">Velocita</span>
                <RockerRating value={selected.speed} label="Velocita" />
              </div>
              <div>
                <span className="metric-label">Batteria</span>
                <RockerRating value={{ corta: 1, media: 2, lunga: 3 }[selected.battery]} label="Batteria" max={3} />
                <strong>{selected.battery}</strong>
              </div>
              <div>
                <span className="metric-label">Rumore</span>
                <RockerRating value={selected.loudness} label="Rumore" tone="negative" />
              </div>
            </div>

            <div className="mirrors" aria-label="Stato specchi">
              <MirrorIcon label="sx" state={selected.mirrors.sx} />
              <MirrorIcon label="centro" state={selected.mirrors.centro} />
              <MirrorIcon label="dx" state={selected.mirrors.dx} />
            </div>

            {selected.flaws.length > 0 && (
              <div className="flaws">
                <span>Difetti fatali</span>
                {selected.flaws.map((flaw) => (
                  <p key={flaw}>{flaw}</p>
                ))}
              </div>
            )}
          </section>

          <section className="review-form" aria-label="Scrivi recensione">
            <h3>Lascia una recensione</h3>
            <form onSubmit={addReview}>
              <input name="author" placeholder="Nome" />
              <select name="rating" defaultValue="3" aria-label="Valutazione">
                <option value="5">5 - ottimo</option>
                <option value="4">4 - buono</option>
                <option value="3">3 - medio</option>
                <option value="2">2 - scarso</option>
                <option value="1">1 - pessimo</option>
              </select>
              <textarea name="text" placeholder="Com'e andato il turno con questo mezzo?" rows={3} />
              <button type="submit">Invia in moderazione</button>
            </form>
          </section>

          <section className="reviews" aria-label="Recensioni">
            <h3>Recensioni</h3>
            {visibleReviews.length ? (
              visibleReviews.map((review) => (
                <article key={review.id} className="review">
                  <div>
                    <strong>{review.author}</strong>
                    <RatingDots value={review.rating} />
                  </div>
                  <p>{review.text}</p>
                </article>
              ))
            ) : (
              <p className="muted">Nessuna recensione approvata.</p>
            )}
          </section>
        </>
      ) : (
        <section className="missing-card">
          <h2>{normalizedQuery || 'Codice non inserito'}</h2>
          <p>Non esiste ancora una scheda per questo trattorino.</p>
          <button type="button" onClick={createTractor} disabled={!normalizedQuery}>
            Crea scheda
          </button>
        </section>
      )}

      {toast && (
        <button className="toast" type="button" onClick={() => setToast('')}>
          {toast}
        </button>
      )}

      {adminOpen && (
        <div className="admin-backdrop" role="presentation" onClick={() => setAdminOpen(false)}>
          <aside className="admin-sheet" aria-label="Admin" onClick={(event) => event.stopPropagation()}>
            <div className="sheet-head">
              <h2>Admin</h2>
              <button type="button" onClick={() => setAdminOpen(false)} aria-label="Chiudi admin">
                Chiudi
              </button>
            </div>

            {!isAdmin ? (
              <form className="pin-form" onSubmit={unlockAdmin}>
                <label htmlFor="pin">Codice a 4 cifre</label>
                <input
                  id="pin"
                  value={pin}
                  onChange={(event) => setPin(event.target.value.replace(/\D/g, '').slice(0, 4))}
                  inputMode="numeric"
                  placeholder="0000"
                />
                <button type="submit">Entra</button>
              </form>
            ) : (
              <div className="moderation-list">
                {pendingCount === 0 && <p className="muted">Niente da moderare.</p>}
                {tractors.flatMap((tractor) =>
                  tractor.reviews
                    .filter((review) => review.status === 'in_attesa')
                    .map((review) => (
                      <article key={review.id} className="moderation-item">
                        <span>{tractor.code}</span>
                        <strong>{review.author}</strong>
                        <p>{review.text}</p>
                        <div>
                          <button type="button" onClick={() => moderate(review.id, 'approve')}>
                            Approva
                          </button>
                          <button type="button" className="delete" onClick={() => moderate(review.id, 'delete')}>
                            Elimina
                          </button>
                        </div>
                      </article>
                    )),
                )}
              </div>
            )}
          </aside>
        </div>
      )}
    </main>
  )
}

export default App
