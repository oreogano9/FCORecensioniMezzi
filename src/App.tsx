import { useEffect, useMemo, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { seedTractors } from './data'
import type { MirrorState, ModerationStatus, SuggestionKind, Tractor } from './data'
import './App.css'

type Filter = 'tutti' | 'attenzione' | 'silenziosi' | 'batteria-lunga'
type TractorPatch = Partial<Pick<Tractor, 'speed' | 'battery' | 'loudness' | 'mirrors' | 'flaws'>>

const uid = () => crypto.randomUUID()
const LOCAL_STORAGE_KEY = 'fco-trattorini-v2'
const LEGACY_LOCAL_STORAGE_KEY = 'fco-trattorini'
const filters: { id: Filter; label: string }[] = [
  { id: 'tutti', label: 'Tutti' },
  { id: 'attenzione', label: 'Attenzione' },
  { id: 'silenziosi', label: 'Silenziosi' },
  { id: 'batteria-lunga', label: 'Batteria lunga' },
]

function getTimeTheme() {
  const hour = new Date().getHours()
  return hour >= 7 && hour < 19 ? 'day' : 'night'
}

function normalizeCode(value: string) {
  const cleaned = value.trim().toUpperCase().replace(/\s/g, '')
  const match = cleaned.match(/^([A-Z]+)(\d{1,3})$/)
  return match ? `${match[1]}${match[2].padStart(2, '0')}` : cleaned
}

function compareTractorCodes(first: Tractor, second: Tractor) {
  const firstNumber = Number(first.code.match(/\d+/)?.[0] ?? Number.MAX_SAFE_INTEGER)
  const secondNumber = Number(second.code.match(/\d+/)?.[0] ?? Number.MAX_SAFE_INTEGER)
  return firstNumber !== secondNumber ? firstNumber - secondNumber : first.code.localeCompare(second.code)
}

function mergeSeedTractors(tractors: Tractor[]) {
  return [...tractors].sort(compareTractorCodes)
}

function loadLocalTractors() {
  const stored = localStorage.getItem(LOCAL_STORAGE_KEY)
  if (!stored) return seedTractors
  try {
    return mergeSeedTractors(JSON.parse(stored) as Tractor[])
  } catch {
    return seedTractors
  }
}

function saveLocalTractors(tractors: Tractor[]) {
  localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(tractors))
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
  const payload = (await response.json()) as { tractors?: Tractor[]; error?: string; adminToken?: string }
  if (!response.ok) throw new Error(payload.error ?? 'Salvataggio remoto non disponibile')
  return payload
}

function DangerIcon() {
  return <svg viewBox="0 0 24 24" aria-hidden="true" className="danger-icon"><path d="M12 3 22 20H2L12 3Z" /><path d="M12 9v5" /><path d="M12 17h.01" /></svg>
}

function BackIcon() {
  return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m14 5-7 7 7 7" /><path d="M7 12h11" /></svg>
}

function MirrorIcon({ state, label }: { state: MirrorState; label: string }) {
  const side = { sx: 'Sinistro', centro: 'Centrale', dx: 'Destro' }[label] ?? label
  const condition = { ok: 'Funzionante', warning: 'Danneggiato', danger: 'Assente', unknown: '' }[state]
  const stem = label === 'sx' ? 'M37 31 14 36' : label === 'dx' ? 'M27 31 50 36' : 'M32 31V41'
  const glass = label === 'sx' ? 'M6 32c4-8 13-10 19-5l-2 11c-7 2-14 0-17-6Z' : label === 'dx' ? 'M58 32c-4-8-13-10-19-5l2 11c7 2 14 0 17-6Z' : 'M23 35c4-6 14-6 18 0v8H23v-8Z'
  const shine = label === 'sx' ? 'm11 32 8-2' : label === 'dx' ? 'm53 32-8-2' : 'M28 38h8'
  return <span className={`mirror mirror-${state} mirror-${label}`} aria-label={`${side}: ${condition}`}><strong>{side}</strong><svg viewBox="0 0 64 48" aria-hidden="true"><path className="mirror-stem" d={stem} /><path className="mirror-glass" d={glass} /><path className="mirror-shine" d={shine} /></svg><small>{condition}</small></span>
}

function RatingDots({ value, max = 5 }: { value: number; max?: number }) {
  return <span className="dots" aria-label={`${value} su ${max}`}>{Array.from({ length: max }, (_, index) => <span key={index} className={index < value ? 'dot dot-on' : 'dot'} />)}</span>
}

function TriangleMeter({ value, label, tone = 'positive', max = 5, compact = false }: { value: number | null; label: string; tone?: 'positive' | 'negative'; max?: number; compact?: boolean }) {
  const fill = value === null ? 118 : Math.max(0, Math.min(1, value / max)) * 118
  const ratio = value === null ? 0 : value / max
  const level = ratio <= 1 / 3 ? 0 : ratio <= 2 / 3 ? 1 : 2
  const color = value === null ? 'var(--muted)' : tone === 'positive'
    ? ['var(--danger)', 'var(--warning)', 'var(--ok)'][level]
    : ['var(--ok)', 'var(--warning)', 'var(--danger)'][level]
  const id = `${label}-${tone}-${max}-${compact ? 'small' : 'full'}`
  return <span className={`triangle-meter${compact ? ' triangle-meter-compact' : ''}${value === null ? ' triangle-meter-unknown' : ''}`} aria-label={value === null ? `${label}: non indicato` : `${label}: ${value} su ${max}`}><svg viewBox="0 0 120 46" role="img"><defs><clipPath id={`${id}-clip`}><rect x="0" y="0" width={fill} height="46" /></clipPath></defs><path className="triangle-base" d="M2 43h116V3L2 43Z" /><path d="M2 43h116V3L2 43Z" fill={color} clipPath={`url(#${id}-clip)`} /><path className="triangle-outline" d="M2 43h116V3" /></svg></span>
}

function batteryMeterValue(battery: Tractor['battery']) {
  return battery === null ? null : { corta: 1, media: 2, lunga: 3 }[battery]
}

function reportLabel(tractor: Tractor) {
  const latest = tractor.reviews.map((review) => review.createdAt).filter(Boolean).sort().at(-1)
  if (!latest) return tractor.reviews.length ? 'Segnalazione presente' : 'Nessuna segnalazione recente'
  const days = Math.floor((Date.now() - new Date(latest).getTime()) / 86_400_000)
  if (days <= 0) return 'Segnalato oggi'
  if (days === 1) return 'Segnalato ieri'
  return `Segnalato ${days} giorni fa`
}

function describeTractorPatch(patch: TractorPatch) {
  if ('speed' in patch) return patch.speed === null ? 'Velocita non indicata' : `Velocita impostata a ${patch.speed}/5`
  if ('battery' in patch) return patch.battery === null ? 'Batteria non indicata' : `Batteria impostata su ${patch.battery}`
  if ('loudness' in patch) return patch.loudness === null ? 'Rumore non indicato' : `Rumore impostato a ${patch.loudness}/5`
  if ('mirrors' in patch) return 'Stato specchietti aggiornato'
  return 'Problemi segnalati aggiornati'
}

function App() {
  const [tractors, setTractors] = useState<Tractor[]>(loadLocalTractors)
  const [query, setQuery] = useState('')
  const [selectedCode, setSelectedCode] = useState<string | null>(null)
  const [filter, setFilter] = useState<Filter>('tutti')
  const [reviewOpen, setReviewOpen] = useState(false)
  const [suggestionOpen, setSuggestionOpen] = useState(false)
  const [reviewRating, setReviewRating] = useState(3)
  const [adminOpen, setAdminOpen] = useState(false)
  const [mapOpen, setMapOpen] = useState(false)
  const [editMode, setEditMode] = useState(false)
  const [editDraft, setEditDraft] = useState<TractorPatch | null>(null)
  const [editFlaws, setEditFlaws] = useState('')
  const [pin, setPin] = useState('')
  const [adminToken, setAdminToken] = useState(() => sessionStorage.getItem('fco-admin-token') ?? '')
  const [toast, setToast] = useState('')
  const adminHoldTimer = useRef<number | undefined>(undefined)
  const adminHoldTriggered = useRef(false)

  useEffect(() => {
    const applyTimeTheme = () => { document.documentElement.dataset.theme = getTimeTheme() }
    applyTimeTheme()
    const interval = window.setInterval(applyTimeTheme, 60 * 1000)
    return () => { window.clearInterval(interval); delete document.documentElement.dataset.theme }
  }, [])

  useEffect(() => {
    let active = true
    localStorage.removeItem(LEGACY_LOCAL_STORAGE_KEY)
    fetchTractors().then((remote) => { if (active) { setTractors(remote); saveLocalTractors(remote) } }).catch(() => { if (active) setTractors(loadLocalTractors()) })
    return () => { active = false }
  }, [])

  const normalizedQuery = normalizeCode(query)
  const selected = selectedCode ? tractors.find((tractor) => tractor.code === selectedCode) : undefined
  const editableValues = selected ? {
    speed: editDraft?.speed === undefined ? selected.speed : editDraft.speed,
    battery: editDraft?.battery === undefined ? selected.battery : editDraft.battery,
    loudness: editDraft?.loudness === undefined ? selected.loudness : editDraft.loudness,
    mirrors: editDraft?.mirrors ?? selected.mirrors,
  } : undefined
  const visibleReviews = useMemo(() => selected?.reviews.filter((review) => review.status === 'approvata') ?? [], [selected])
  const pendingCount = tractors.reduce((total, tractor) => total + tractor.reviews.filter((review) => review.status === 'in_attesa').length + (tractor.suggestions ?? []).filter((suggestion) => suggestion.status === 'in_attesa').length, 0)
  const visibleTractors = useMemo(() => tractors.filter((tractor) => {
    const matchesQuery = !normalizedQuery || tractor.code.includes(normalizedQuery)
    const matchesFilter = filter === 'tutti' || (filter === 'attenzione' && tractor.flaws.length > 0) || (filter === 'silenziosi' && tractor.loudness !== null && tractor.loudness <= 2) || (filter === 'batteria-lunga' && tractor.battery === 'lunga')
    return matchesQuery && matchesFilter
  }).sort(compareTractorCodes), [tractors, normalizedQuery, filter])
  const exactMatch = tractors.some((tractor) => tractor.code === normalizedQuery)

  function updateLocalTractors(next: Tractor[]) { setTractors(next); saveLocalTractors(next) }
  function startAdminHold() {
    adminHoldTriggered.current = false
    adminHoldTimer.current = window.setTimeout(() => {
      adminHoldTriggered.current = true
      setAdminOpen(true)
    }, 5000)
  }
  function stopAdminHold() {
    if (adminHoldTimer.current !== undefined) window.clearTimeout(adminHoldTimer.current)
    adminHoldTimer.current = undefined
  }
  function syncAction(body: unknown, fallback: Tractor[], message: string) {
    updateLocalTractors(fallback); setToast(message)
    sendAction(body).then((payload) => { if (payload.tractors) updateLocalTractors(mergeSeedTractors(payload.tractors)) }).catch(() => setToast(`${message} Salvato su questo dispositivo.`))
  }
  function openTractor(code: string) { setSelectedCode(code); setQuery(''); window.requestAnimationFrame(() => window.scrollTo({ top: 0, behavior: 'smooth' })) }
  function returnHome() { setSelectedCode(null); setReviewOpen(false); setSuggestionOpen(false); setEditMode(false); setEditDraft(null); setQuery(''); window.scrollTo({ top: 0, behavior: 'smooth' }) }
  function createTractor() {
    if (!normalizedQuery) return
    const nextTractor: Tractor = { code: normalizedQuery, speed: 3, battery: 'media', loudness: 2, mirrors: { sx: 'warning', centro: 'warning', dx: 'warning' }, flaws: [], images: [], reviews: [], suggestions: [], changes: [] }
    syncAction({ action: 'createTractor', code: normalizedQuery }, [nextTractor, ...tractors], `Scheda ${normalizedQuery} creata.`)
    openTractor(normalizedQuery)
  }
  function addReview(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (!selected) return
    const form = new FormData(event.currentTarget); const text = String(form.get('text') ?? '').trim(); const author = String(form.get('author') ?? '').trim() || 'Anonimo'
    if (!text) return
    const review = { id: uid(), author, text, rating: reviewRating, status: 'in_attesa' as ModerationStatus, createdAt: new Date().toISOString() }
    const next = tractors.map((tractor) => tractor.code === selected.code ? { ...tractor, reviews: [review, ...tractor.reviews] } : tractor)
    syncAction({ action: 'addReview', code: selected.code, review }, next, 'Recensione inviata in moderazione.')
    event.currentTarget.reset(); setReviewRating(3); setReviewOpen(false)
  }
  function addImages(files: FileList | null) {
    if (!selected || !files?.length) return
    const readers = Array.from(files).slice(0, 4).map((file) => new Promise<string>((resolve) => { const reader = new FileReader(); reader.onload = () => resolve(String(reader.result)); reader.readAsDataURL(file) }))
    Promise.all(readers).then((images) => {
      const next = tractors.map((tractor) => tractor.code === selected.code ? { ...tractor, images: [...images, ...tractor.images].slice(0, 8) } : tractor)
      syncAction({ action: 'addImages', code: selected.code, images }, next, 'Immagini aggiunte alla scheda.')
    })
  }
  function removeImage(index: number) {
    if (!selected || !adminToken) return
    const next = tractors.map((tractor) => tractor.code === selected.code ? { ...tractor, images: tractor.images.filter((_, imageIndex) => imageIndex !== index) } : tractor)
    syncAction({ action: 'deleteImage', code: selected.code, index, adminToken }, next, 'Foto eliminata.')
  }
  function addSuggestion(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (!selected) return
    const form = new FormData(event.currentTarget)
    const text = String(form.get('text') ?? '').trim()
    if (!text) return
    const suggestion = { id: uid(), author: String(form.get('author') ?? '').trim() || 'Anonimo', kind: String(form.get('kind') ?? 'altro') as SuggestionKind, text, status: 'in_attesa' as ModerationStatus, createdAt: new Date().toISOString() }
    const next = tractors.map((tractor) => tractor.code === selected.code ? { ...tractor, suggestions: [suggestion, ...(tractor.suggestions ?? [])] } : tractor)
    syncAction({ action: 'addSuggestion', code: selected.code, suggestion }, next, 'Modifica inviata in moderazione.')
    event.currentTarget.reset(); setSuggestionOpen(false)
  }
  function moderate(reviewId: string, action: 'approve' | 'delete') {
    const next = tractors.map((tractor) => ({ ...tractor, reviews: tractor.reviews.map((review) => review.id === reviewId && action === 'approve' ? { ...review, status: 'approvata' as ModerationStatus } : review).filter((review) => review.id !== reviewId || action !== 'delete') }))
    syncAction({ action: 'moderate', reviewId, moderation: action, adminToken }, next, action === 'approve' ? 'Recensione approvata.' : 'Recensione eliminata.')
  }
  function moderateSuggestion(suggestionId: string, action: 'approve' | 'delete') {
    const next = tractors.map((tractor) => ({ ...tractor, suggestions: (tractor.suggestions ?? []).map((suggestion) => suggestion.id === suggestionId && action === 'approve' ? { ...suggestion, status: 'approvata' as ModerationStatus } : suggestion).filter((suggestion) => suggestion.id !== suggestionId || action !== 'delete') }))
    syncAction({ action: 'moderateSuggestion', suggestionId, moderation: action, adminToken }, next, action === 'approve' ? 'Modifica segnata come esaminata.' : 'Suggerimento eliminato.')
  }
  function updateTractor(patch: TractorPatch, message: string) {
    if (!selected) return
    const change = { id: uid(), message: describeTractorPatch(patch), createdAt: new Date().toISOString() }
    const next = tractors.map((tractor) => tractor.code === selected.code ? { ...tractor, ...patch, changes: [change, ...(tractor.changes ?? [])].slice(0, 30) } : tractor)
    syncAction({ action: 'updateTractor', code: selected.code, patch }, next, message)
  }
  function deleteTractor() {
    if (!selected || !window.confirm(`Eliminare definitivamente la scheda ${selected.code}?`)) return
    const code = selected.code
    syncAction({ action: 'deleteTractor', code, adminToken }, tractors.filter((tractor) => tractor.code !== code), `Scheda ${code} eliminata.`)
    returnHome()
  }
  function cycleMetric(metric: 'speed' | 'loudness') {
    if (!selected || !editDraft) return
    const draftValue = editDraft[metric]
    const value = draftValue === undefined ? selected[metric] : draftValue
    setEditDraft({ ...editDraft, [metric]: value === null ? 1 : value === 5 ? null : value + 1 })
  }
  function cycleBattery() {
    if (!selected || !editDraft) return
    const battery = editDraft.battery === undefined ? selected.battery : editDraft.battery
    const next = battery === null ? 'corta' : { corta: 'media', media: 'lunga', lunga: null }[battery] as Tractor['battery']
    setEditDraft({ ...editDraft, battery: next })
  }
  function cycleMirror(position: keyof Tractor['mirrors']) {
    if (!selected || !editDraft) return
    const mirrors = editDraft.mirrors ?? selected.mirrors
    const nextState = { ok: 'warning', warning: 'danger', danger: 'unknown', unknown: 'ok' }[mirrors[position]] as MirrorState
    setEditDraft({ ...editDraft, mirrors: { ...mirrors, [position]: nextState } })
  }
  function toggleEditMode() {
    if (!selected) return
    if (editMode) {
      const flaws = editFlaws.split('\n').map((flaw) => flaw.trim()).filter(Boolean)
      const patch: TractorPatch = { ...editDraft, flaws }
      const hasChanged = patch.speed !== selected.speed || patch.battery !== selected.battery || patch.loudness !== selected.loudness || patch.flaws?.join('\n') !== selected.flaws.join('\n') || JSON.stringify(patch.mirrors) !== JSON.stringify(selected.mirrors)
      if (hasChanged) updateTractor(patch, 'Scheda aggiornata.')
      setEditMode(false)
      setEditDraft(null)
      return
    }
    setEditFlaws(selected.flaws.join('\n'))
    setEditDraft({ speed: selected.speed, battery: selected.battery, loudness: selected.loudness, mirrors: { ...selected.mirrors } })
    setEditMode(true)
  }
  async function unlockAdmin(event: FormEvent) {
    event.preventDefault()
    try {
      const payload = await sendAction({ action: 'adminLogin', pin })
      if (!payload.adminToken) throw new Error('Accesso admin non disponibile')
      sessionStorage.setItem('fco-admin-token', payload.adminToken); setAdminToken(payload.adminToken); setPin('')
    } catch (error) { setToast(error instanceof Error ? error.message : 'Codice admin errato') }
  }

  if (selected) return <main className="app-shell detail-shell">
    <header className="topbar detail-topbar"><button className="icon-button icon-button-plain" type="button" onClick={returnHome} aria-label="Torna alla ricerca"><BackIcon /></button><div><p className="airport">FCO</p><h1>Recensioni Trattorini</h1></div><button className="map-button" type="button" onClick={() => setMapOpen(true)} aria-label="Apri cartina piazzali"><img src="/fco-apron-map.png" alt="" /></button></header>
    <section className="tractor-card" aria-labelledby="tractor-title">
      <div className="card-head"><div><p className="label">Scheda mezzo</p><h2 id="tractor-title">{selected.code}{selected.flaws.length > 0 && <DangerIcon />}</h2></div><span className={selected.flaws.length ? 'risk risk-high' : 'risk risk-ok'}>{selected.flaws.length ? 'ATTENZIONE' : 'PRONTO'}</span></div>
      <p className="last-report">{reportLabel(selected)}</p>
      {editMode ? <div className="flaws flaws-editor"><span>Problemi segnalati</span><textarea value={editFlaws} onChange={(event) => setEditFlaws(event.target.value)} placeholder="Un problema per riga" rows={4} /></div> : selected.flaws.length > 0 && <div className="flaws"><span>Problemi segnalati</span>{selected.flaws.map((flaw) => <p key={flaw}>{flaw}</p>)}</div>}
      <div className="metrics">
        {editMode ? <button className="metric-control" type="button" onClick={() => cycleMetric('speed')}><span className="metric-label">Velocita</span><TriangleMeter value={editableValues?.speed ?? null} label="Velocita" /><small className="metric-scale"><span>Lenta</span><span>Veloce</span></small></button> : <div><span className="metric-label">Velocita</span><TriangleMeter value={selected.speed} label="Velocita" /><small className="metric-scale"><span>Lenta</span><span>Veloce</span></small></div>}
        {editMode ? <button className="metric-control" type="button" onClick={cycleBattery}><span className="metric-label">Batteria</span><TriangleMeter value={batteryMeterValue(editableValues?.battery ?? null)} label="Batteria" max={3} /><small className="metric-scale"><span>Corta</span><span>Lunga</span></small></button> : <div><span className="metric-label">Batteria</span><TriangleMeter value={batteryMeterValue(selected.battery)} label="Batteria" max={3} /><small className="metric-scale"><span>Corta</span><span>Lunga</span></small></div>}
        {editMode ? <button className="metric-control" type="button" onClick={() => cycleMetric('loudness')}><span className="metric-label">Rumore</span><TriangleMeter value={editableValues?.loudness ?? null} label="Rumore" tone="negative" /><small className="metric-scale"><span>Silenzioso</span><span>Rumoroso</span></small></button> : <div><span className="metric-label">Rumore</span><TriangleMeter value={selected.loudness} label="Rumore" tone="negative" /><small className="metric-scale"><span>Silenzioso</span><span>Rumoroso</span></small></div>}
      </div>
      <section className="mirrors" aria-label="Stato specchietti"><span className="mirrors-title">Specchietti</span><div className="mirrors-grid">{editMode ? <><button className="mirror-control" type="button" onClick={() => cycleMirror('sx')}><MirrorIcon label="sx" state={editableValues?.mirrors.sx ?? selected.mirrors.sx} /></button><button className="mirror-control" type="button" onClick={() => cycleMirror('centro')}><MirrorIcon label="centro" state={editableValues?.mirrors.centro ?? selected.mirrors.centro} /></button><button className="mirror-control" type="button" onClick={() => cycleMirror('dx')}><MirrorIcon label="dx" state={editableValues?.mirrors.dx ?? selected.mirrors.dx} /></button></> : <><MirrorIcon label="sx" state={selected.mirrors.sx} /><MirrorIcon label="centro" state={selected.mirrors.centro} /><MirrorIcon label="dx" state={selected.mirrors.dx} /></>}</div></section>
      <div className="image-rail">{selected.images.length ? selected.images.map((image, index) => <div key={`${image}-${index}`} className="image-item"><img src={image} alt={`Trattorino ${selected.code}`} />{adminToken && <button className="image-delete" type="button" onClick={() => removeImage(index)} aria-label={`Elimina foto ${index + 1}`}>×</button>}</div>) : <div className="empty-image">Nessuna foto</div>}</div>
      <label className="upload"><input type="file" accept="image/*" multiple onChange={(event) => addImages(event.target.files)} />Aggiungi foto</label>
      <button className={editMode ? 'edit-tractor-button edit-tractor-active' : 'edit-tractor-button'} type="button" onClick={toggleEditMode}>{editMode ? 'Fine modifica' : 'Modifica scheda'}</button>{adminToken && <button className="delete-tractor-button" type="button" onClick={deleteTractor}>Elimina trattorino</button>}
    </section>
    {!editMode && <section className="reviews" aria-label="Recensioni"><div className="section-head"><div><h3>Recensioni</h3><p className="muted">{visibleReviews.length} approvate</p></div><button type="button" onClick={() => setReviewOpen(true)}>Scrivi</button></div>{visibleReviews.length ? visibleReviews.map((review) => <article key={review.id} className="review"><div><strong>{review.author}</strong><RatingDots value={review.rating} /></div><p>{review.text}</p></article>) : <p className="muted">Nessuna recensione approvata.</p>}</section>}
    {reviewOpen && <div className="admin-backdrop" role="presentation" onClick={() => setReviewOpen(false)}><aside className="admin-sheet review-sheet" aria-label="Scrivi recensione" onClick={(event) => event.stopPropagation()}><div className="sheet-head"><h2>Recensione</h2><button className="icon-button icon-button-plain" type="button" onClick={() => setReviewOpen(false)} aria-label="Chiudi">×</button></div><form className="review-form" onSubmit={addReview}><div className="rating-picker" aria-label="Valutazione">{[1, 2, 3, 4, 5].map((rating) => <button key={rating} className={rating <= reviewRating ? 'rating-choice rating-choice-on' : 'rating-choice'} type="button" onClick={() => setReviewRating(rating)} aria-label={`${rating} su 5`}>{rating}</button>)}</div><input name="author" placeholder="Nome (facoltativo)" /><textarea name="text" placeholder="Com'e andato il turno con questo mezzo?" rows={4} required /><button type="submit">Invia in moderazione</button></form></aside></div>}
    {suggestionOpen && <SuggestionSheet close={() => setSuggestionOpen(false)} submit={addSuggestion} />}
    {toast && <button className="toast" type="button" onClick={() => setToast('')}>{toast}</button>}
    <AdminSheet open={adminOpen} close={() => setAdminOpen(false)} adminToken={adminToken} pin={pin} setPin={setPin} unlock={unlockAdmin} tractors={tractors} pendingCount={pendingCount} moderate={moderate} moderateSuggestion={moderateSuggestion} />
    <MapSheet open={mapOpen} close={() => setMapOpen(false)} />
  </main>

  return <main className="app-shell">
    <header className="topbar"><div><p className="airport">FCO</p><h1>Recensioni Trattorini</h1></div><button className="map-button" type="button" onPointerDown={startAdminHold} onPointerUp={stopAdminHold} onPointerCancel={stopAdminHold} onPointerLeave={stopAdminHold} onClick={() => { if (adminHoldTriggered.current) { adminHoldTriggered.current = false; return }; setMapOpen(true) }} aria-label="Apri cartina piazzali"><img src="/fco-apron-map.png" alt="" /></button></header>
    <section className="search-block search-home" aria-label="Cerca trattorino"><label htmlFor="tractor-search">Cerca codice trattorino</label><div className="search-row"><input id="tractor-search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="AS05" maxLength={6} autoCapitalize="characters" /><button className="search-create" type="button" onClick={() => { if (!normalizedQuery) { document.getElementById('tractor-search')?.focus(); setToast('Inserisci il codice del nuovo trattorino.') } else if (exactMatch) { openTractor(normalizedQuery) } else { createTractor() } }} aria-label="Crea trattorino"><span aria-hidden="true">+</span></button></div><div className="filter-row" aria-label="Filtri">{filters.map((option) => <button key={option.id} className={filter === option.id ? 'filter filter-active' : 'filter'} type="button" onClick={() => setFilter(option.id)}>{option.label}</button>)}</div></section>
    <section className="tractor-index" aria-label="Trattorini inseriti"><div className="index-head"><span>{normalizedQuery ? 'Risultati' : 'Mezzi inseriti'}</span><small>{visibleTractors.length}</small></div><div className="signal-legend" aria-label="Legenda indicatori"><span><b>VEL</b> velocita</span><span><b>BAT</b> batteria</span><span><b>RUM</b> rumore: verde basso, rosso alto</span></div>{visibleTractors.map((tractor) => <button key={tractor.code} className="tractor-index-row" type="button" onClick={() => openTractor(tractor.code)}><div className="tractor-row-title"><span>{tractor.code}{tractor.flaws.length > 0 && <DangerIcon />}</span><small>{reportLabel(tractor)}</small></div><div className="row-signals"><span><b>VEL</b><TriangleMeter value={tractor.speed} label={`${tractor.code}-velocita`} compact /></span><span><b>BAT</b><TriangleMeter value={batteryMeterValue(tractor.battery)} label={`${tractor.code}-batteria`} max={3} compact /></span><span><b>RUM</b><TriangleMeter value={tractor.loudness} label={`${tractor.code}-rumore`} tone="negative" compact /></span></div></button>)}{normalizedQuery && !exactMatch && <button className="create-row" type="button" onClick={createTractor}><span>Crea scheda {normalizedQuery}</span><small>Nuovo trattorino</small></button>}{!visibleTractors.length && !normalizedQuery && <p className="muted">Nessun mezzo in questo filtro.</p>}</section>
    {toast && <button className="toast" type="button" onClick={() => setToast('')}>{toast}</button>}
    <AdminSheet open={adminOpen} close={() => setAdminOpen(false)} adminToken={adminToken} pin={pin} setPin={setPin} unlock={unlockAdmin} tractors={tractors} pendingCount={pendingCount} moderate={moderate} moderateSuggestion={moderateSuggestion} />
    <MapSheet open={mapOpen} close={() => setMapOpen(false)} />
  </main>
}

function SuggestionSheet({ close, submit }: { close: () => void; submit: (event: FormEvent<HTMLFormElement>) => void }) {
  return <div className="admin-backdrop" role="presentation" onClick={close}><aside className="admin-sheet review-sheet" aria-label="Suggerisci modifiche" onClick={(event) => event.stopPropagation()}><div className="sheet-head"><h2>Suggerisci modifiche</h2><button className="icon-button icon-button-plain" type="button" onClick={close} aria-label="Chiudi">×</button></div><form className="review-form" onSubmit={submit}><label className="form-label" htmlFor="suggestion-kind">Area da correggere</label><select id="suggestion-kind" name="kind" defaultValue="velocita"><option value="velocita">Velocita</option><option value="batteria">Batteria</option><option value="rumore">Rumore</option><option value="specchi">Specchietti</option><option value="difetto">Difetto / attenzione</option><option value="altro">Altro</option></select><textarea name="text" placeholder="Es. Specchio destro assente, batteria dura piu di quanto indicato..." rows={4} required /><input name="author" placeholder="Nome (facoltativo)" /><button type="submit">Invia suggerimento</button></form></aside></div>
}

function MapSheet({ open, close }: { open: boolean; close: () => void }) {
  if (!open) return null
  return <div className="admin-backdrop map-backdrop" role="presentation"><aside className="admin-sheet map-sheet" aria-label="Cartina piazzali FCO"><button className="map-close icon-button icon-button-plain" type="button" onClick={close} aria-label="Chiudi">×</button><ZoomableMap /></aside></div>
}

function ZoomableMap() {
  const [scale, setScale] = useState(1)
  const pointers = useRef(new Map<number, { x: number; y: number }>())
  const pinch = useRef({ distance: 0, scale: 1 })

  const distance = () => {
    const [first, second] = Array.from(pointers.current.values())
    return first && second ? Math.hypot(first.x - second.x, first.y - second.y) : 0
  }

  return <div className="zoom-map-viewport" onPointerDown={(event) => { pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY }); event.currentTarget.setPointerCapture(event.pointerId); if (pointers.current.size === 2) pinch.current = { distance: distance(), scale } }} onPointerMove={(event) => { if (!pointers.current.has(event.pointerId)) return; pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY }); if (pointers.current.size === 2 && pinch.current.distance) setScale(Math.min(4, Math.max(1, pinch.current.scale * distance() / pinch.current.distance))) }} onPointerUp={(event) => { pointers.current.delete(event.pointerId) }} onPointerCancel={(event) => { pointers.current.delete(event.pointerId) }} onDoubleClick={() => setScale((current) => current === 1 ? 2 : 1)}><img className="apron-map" src="/fco-apron-map.png" alt="Cartina dei piazzali di Roma Fiumicino" style={{ transform: `scale(${scale})` }} /></div>
}

function AdminSheet({ open, close, adminToken, pin, setPin, unlock, tractors, pendingCount, moderate, moderateSuggestion }: { open: boolean; close: () => void; adminToken: string; pin: string; setPin: (value: string) => void; unlock: (event: FormEvent) => void; tractors: Tractor[]; pendingCount: number; moderate: (reviewId: string, action: 'approve' | 'delete') => void; moderateSuggestion: (suggestionId: string, action: 'approve' | 'delete') => void }) {
  if (!open) return null
  const recentChanges = tractors.flatMap((tractor) => (tractor.changes ?? []).map((change) => ({ ...change, code: tractor.code }))).sort((first, second) => second.createdAt.localeCompare(first.createdAt)).slice(0, 12)
  return <div className="admin-backdrop" role="presentation" onClick={close}><aside className="admin-sheet" aria-label="Admin" onClick={(event) => event.stopPropagation()}><div className="sheet-head"><h2>Admin</h2><button className="icon-button icon-button-plain" type="button" onClick={close} aria-label="Chiudi">×</button></div>{!adminToken ? <form className="pin-form" onSubmit={unlock}><label htmlFor="pin">Codice a 4 cifre</label><input id="pin" value={pin} onChange={(event) => setPin(event.target.value.replace(/\D/g, '').slice(0, 4))} inputMode="numeric" autoComplete="one-time-code" placeholder="0000" required /><button type="submit">Entra</button></form> : <div className="moderation-list"><section className="activity-list" aria-label="Ultime modifiche"><div className="admin-section-head"><h3>Ultime modifiche</h3><span>{recentChanges.length}</span></div>{recentChanges.length ? recentChanges.map((change) => <article key={change.id} className="activity-item"><strong>{change.code}</strong><p>{change.message}</p><small>{new Date(change.createdAt).toLocaleString('it-IT', { dateStyle: 'short', timeStyle: 'short' })}</small></article>) : <p className="muted">Nessuna modifica recente.</p>}</section><section className="admin-moderation"><div className="admin-section-head"><h3>Moderazione</h3><span>{pendingCount}</span></div>{pendingCount === 0 && <p className="muted">Niente da moderare.</p>}{tractors.flatMap((tractor) => tractor.reviews.filter((review) => review.status === 'in_attesa').map((review) => <article key={review.id} className="moderation-item"><span>{tractor.code} · recensione</span><strong>{review.author}</strong><p>{review.text}</p><div><button type="button" onClick={() => moderate(review.id, 'approve')}>Approva</button><button type="button" className="delete" onClick={() => moderate(review.id, 'delete')}>Elimina</button></div></article>))}{tractors.flatMap((tractor) => (tractor.suggestions ?? []).filter((suggestion) => suggestion.status === 'in_attesa').map((suggestion) => <article key={suggestion.id} className="moderation-item suggestion-item"><span>{tractor.code} · modifica {suggestion.kind}</span><strong>{suggestion.author}</strong><p>{suggestion.text}</p><div><button type="button" onClick={() => moderateSuggestion(suggestion.id, 'approve')}>Esaminata</button><button type="button" className="delete" onClick={() => moderateSuggestion(suggestion.id, 'delete')}>Elimina</button></div></article>))}</section></div>}</aside></div>
}

export default App
