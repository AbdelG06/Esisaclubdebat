import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, Download, Heart, Images, X, ChevronLeft, ChevronRight, Camera, ZoomIn, ZoomOut, RotateCcw } from 'lucide-react'
import { Logo } from '../components/Logo'
import { supabase, isSupabaseConfigured } from '../lib/supabase'
import { recordAnalytics } from '../lib/analytics'

const cloudName = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME
const photos = Array.from({ length: 28 }, (_, index) => ({
  id: `uemf-talks-s4-${String(index + 1).padStart(2, '0')}`,
  alt: `UEMF Talks Saison 4 — photo ${index + 1}`,
}))

function getVisitorId() {
  try {
    const existing = localStorage.getItem('club-gallery-visitor-id')
    if (existing) return existing
  } catch { /* Private browsing may block local storage. */ }
  const id = crypto.randomUUID?.() || 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (char) => {
    const random = Math.random() * 16 | 0
    return (char === 'x' ? random : (random & 0x3 | 0x8)).toString(16)
  })
  try { localStorage.setItem('club-gallery-visitor-id', id) } catch { /* The vote still works for this visit. */ }
  return id
}

function imageUrl(id, width = 900, download = false) {
  if (!cloudName) return ''
  // Keep the attachment flag unqualified: Cloudinary derives the original filename
  // from the public ID, while a custom filename here can produce a malformed URL.
  const transforms = download ? 'fl_attachment' : `f_auto,q_auto,w_${width},c_limit`
  // Cloudinary's dynamic asset folders are organizational; they are not part of the public ID.
  return `https://res.cloudinary.com/${cloudName}/image/upload/${transforms}/${id}.jpg`
}

export function GalleryPage({ onHome }) {
  const [visitorId] = useState(getVisitorId)
  const [liked, setLiked] = useState([])
  const [likeCounts, setLikeCounts] = useState({})
  const [likesReady, setLikesReady] = useState(false)
  const [likeError, setLikeError] = useState('')
  const [pendingLikes, setPendingLikes] = useState([])
  const [activeIndex, setActiveIndex] = useState(null)
  const [loadedPhotoId, setLoadedPhotoId] = useState(null)
  const [zoom, setZoom] = useState(1)
  const [pan, setPan] = useState({ x: 0, y: 0 })
  const pointers = useRef(new Map())
  const gesture = useRef(null)
  const visiblePhotos = photos

  const resetZoom = () => { setZoom(1); setPan({ x: 0, y: 0 }) }
  const setZoomLevel = (value) => {
    const nextZoom = Math.min(4, Math.max(1, value))
    setZoom(nextZoom)
    if (nextZoom === 1) setPan({ x: 0, y: 0 })
  }
  const showPhoto = (direction) => {
    resetZoom()
    setLoadedPhotoId(null)
    pointers.current.clear()
    gesture.current = null
    setActiveIndex((index) => (index + direction + photos.length) % photos.length)
  }
  const limitPan = (x, y, scale, image) => {
    const maxX = image.offsetWidth * (scale - 1) / 2
    const maxY = image.offsetHeight * (scale - 1) / 2
    return { x: Math.max(-maxX, Math.min(maxX, x)), y: Math.max(-maxY, Math.min(maxY, y)) }
  }
  const onImagePointerDown = (event) => {
    event.preventDefault()
    event.currentTarget.setPointerCapture(event.pointerId)
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY })
    if (pointers.current.size >= 2) {
      const [first, second] = [...pointers.current.values()]
      gesture.current = {
        type: 'pinch',
        distance: Math.hypot(second.x - first.x, second.y - first.y),
        center: { x: (first.x + second.x) / 2, y: (first.y + second.y) / 2 },
        zoom,
        pan,
      }
    } else {
      gesture.current = { type: zoom > 1 ? 'pan' : 'swipe', x: event.clientX, y: event.clientY, pan }
    }
  }
  const onImagePointerMove = (event) => {
    if (!pointers.current.has(event.pointerId)) return
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY })
    const activeGesture = gesture.current
    if (pointers.current.size >= 2 && activeGesture?.type === 'pinch') {
      const [first, second] = [...pointers.current.values()]
      const distance = Math.hypot(second.x - first.x, second.y - first.y)
      const center = { x: (first.x + second.x) / 2, y: (first.y + second.y) / 2 }
      const nextZoom = Math.min(4, Math.max(1, activeGesture.zoom * distance / Math.max(activeGesture.distance, 1)))
      setZoom(nextZoom)
      setPan(limitPan(activeGesture.pan.x + center.x - activeGesture.center.x, activeGesture.pan.y + center.y - activeGesture.center.y, nextZoom, event.currentTarget))
      return
    }
    if (pointers.current.size === 1 && activeGesture?.type === 'pan' && zoom > 1) {
      setPan(limitPan(activeGesture.pan.x + event.clientX - activeGesture.x, activeGesture.pan.y + event.clientY - activeGesture.y, zoom, event.currentTarget))
    }
  }
  const onImagePointerUp = (event) => {
    const activeGesture = gesture.current
    pointers.current.delete(event.pointerId)
    if (pointers.current.size === 1 && zoom > 1) {
      const remaining = [...pointers.current.values()][0]
      gesture.current = { type: 'pan', x: remaining.x, y: remaining.y, pan }
      return
    }
    if (pointers.current.size === 0) {
      if (activeGesture?.type === 'swipe') {
        const dx = event.clientX - activeGesture.x
        const dy = event.clientY - activeGesture.y
        if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.2) showPhoto(dx < 0 ? 1 : -1)
      }
      gesture.current = null
    }
  }
  const onImageWheel = (event) => {
    event.preventDefault()
    setZoomLevel(zoom + (event.deltaY < 0 ? 0.25 : -0.25))
  }

  useEffect(() => {
    if (activeIndex === null) resetZoom()
  }, [activeIndex])

  useEffect(() => {
    if (activeIndex !== null) void recordAnalytics('photo_view', photos[activeIndex].id, { oncePerSession: true })
  }, [activeIndex])

  useEffect(() => {
    if (activeIndex === null || navigator.connection?.saveData) return
    const adjacent = [-1, 1].map((offset) => (activeIndex + offset + photos.length) % photos.length)
    adjacent.forEach((index) => {
      const preload = new window.Image()
      preload.decoding = 'async'
      preload.fetchPriority = 'low'
      preload.src = imageUrl(photos[index].id, 1800)
    })
  }, [activeIndex])

  useEffect(() => {
    if (!supabase) return undefined
    let active = true
    const loadLikes = async () => {
      const { data, error } = await supabase.rpc('get_gallery_like_state', { p_visitor_id: visitorId })
      if (!active) return
      if (error) {
        setLikeError(`${error.message}${error.code ? ` (${error.code})` : ''}`)
        return
      }
      const counts = {}
      const likedIds = []
      for (const row of data || []) {
        counts[row.photo_id] = Number(row.like_count)
        if (row.liked) likedIds.push(row.photo_id)
      }
      setLikeCounts(counts)
      setLiked(likedIds)
      setLikeError('')
      setLikesReady(true)
    }
    loadLikes()
    const channel = supabase.channel('gallery-photo-like-counts')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'gallery_photo_likes' }, loadLikes)
      .subscribe()
    return () => { active = false; supabase.removeChannel(channel) }
  }, [visitorId])

  useEffect(() => {
    if (activeIndex === null) return undefined
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKey = (event) => {
      if (event.key === 'Escape') setActiveIndex(null)
      if (event.key === 'ArrowRight') showPhoto(1)
      if (event.key === 'ArrowLeft') showPhoto(-1)
    }
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = previousOverflow
    }
  }, [activeIndex])

  const toggleLike = async (id) => {
    if (!supabase || !likesReady || pendingLikes.includes(id)) return
    const shouldLike = !liked.includes(id)
    setPendingLikes((current) => [...current, id])
    setLikeError('')
    const { data, error } = await supabase.rpc('set_gallery_like', {
      p_photo_id: id,
      p_visitor_id: visitorId,
      p_liked: shouldLike,
    })
    setPendingLikes((current) => current.filter((item) => item !== id))
    if (error) {
      setLikeError(`${error.message}${error.code ? ` (${error.code})` : ''}`)
      return
    }
    const result = Array.isArray(data) ? data[0] : data
    if (!result) return
    setLikeCounts((current) => ({ ...current, [id]: Number(result.like_count) }))
    setLiked((current) => result.liked ? [...new Set([...current, id])] : current.filter((item) => item !== id))
  }
  const current = activeIndex === null ? null : visiblePhotos[activeIndex]

  return <main className="gallery-page">
    <header className="topbar gallery-topbar">
      <a className="brand" href="/" onClick={(event) => { event.preventDefault(); onHome() }}><Logo compact /><span>ESISA <b>DEBATE CLUB</b></span></a>
      <a className="back-link" href="/" onClick={(event) => { event.preventDefault(); onHome() }}><ArrowLeft size={16} /> Retour à l’accueil</a>
    </header>
    <section className="gallery-hero">
      <div className="gallery-hero__copy">
        <span className="eyebrow"><Camera size={14} /> NOS SOUVENIRS, EN IMAGES</span>
        <h1>UEMF Talks<br /><em>Saison 4</em></h1>
        <p>Les meilleurs moments de nos événements, capturés et partagés avec vous.</p>
        <div className="gallery-meta"><span><Images size={15} /> 28 photos</span><i /> <span>Saison 2026–2027</span></div>
      </div>
      <div className="gallery-hero__stamp"><span>BEST</span><b>OF</b><small>2026 — 2027</small></div>
    </section>
    <section className="gallery-content" aria-label="Galerie de photos UEMF Talks">
      <div className="gallery-toolbar"><div><span className="section-kicker">LA GALERIE</span><h2>Les instants qui <em>restent.</em></h2></div><p><Heart size={15} /> {liked.length} photo{liked.length === 1 ? '' : 's'} aimée{liked.length === 1 ? '' : 's'} par vous</p></div>
      {!isSupabaseConfigured && <div className="gallery-setup gallery-setup--likes"><strong>Les likes partagés ne sont pas activés.</strong><span>Configure les variables Supabase dans <code>.env</code>, puis redémarre le site.</span></div>}
      {isSupabaseConfigured && likeError && <div className="gallery-setup gallery-setup--likes"><strong>Erreur Supabase : {likeError}</strong><span>Recharge la page. Si le problème continue, ce message donne le détail à corriger.</span></div>}
      {!cloudName && <div className="gallery-setup"><strong>La galerie attend ses photos.</strong><span>Ajoute le nom Cloudinary dans <code>VITE_CLOUDINARY_CLOUD_NAME</code>, puis dépose tes fichiers avec les identifiants <code>uemf-talks-s4-01</code> à <code>uemf-talks-s4-28</code>.</span></div>}
      <div className="gallery-grid">
        {visiblePhotos.map((photo, index) => <article className="gallery-card" key={photo.id}>
          <button className="gallery-image-button" type="button" onClick={() => { resetZoom(); setLoadedPhotoId(null); setActiveIndex(index) }} aria-label={`Agrandir la photo ${index + 1}`}>
            {cloudName ? <img src={imageUrl(photo.id, 780)} alt={photo.alt} loading={index < 4 ? 'eager' : 'lazy'} /> : <span className="gallery-placeholder"><Camera size={26} /><small>PHOTO {String(index + 1).padStart(2, '0')}</small></span>}
            <span className="gallery-number">{String(index + 1).padStart(2, '0')}</span>
          </button>
          <div className="gallery-card__actions">
            <span>UEMF Talks · Saison 4</span>
            <div>
              <button className={`gallery-like ${liked.includes(photo.id) ? 'is-liked' : ''}`} onClick={() => toggleLike(photo.id)} aria-label={`${liked.includes(photo.id) ? 'Retirer le like' : 'Aimer cette photo'} · ${likeCounts[photo.id] || 0} likes`} aria-pressed={liked.includes(photo.id)} disabled={!likesReady || pendingLikes.includes(photo.id)}><Heart size={16} fill={liked.includes(photo.id) ? 'currentColor' : 'none'} /><span>{likeCounts[photo.id] || 0}</span></button>
              {cloudName && <a className="icon-action" href={imageUrl(photo.id, 0, true)} download onClick={() => { void recordAnalytics('download', photo.id) }} aria-label="Télécharger cette photo"><Download size={17} /></a>}
            </div>
          </div>
        </article>)}
      </div>
    </section>
    <footer className="gallery-footer"><Logo compact /><span>Des souvenirs signés ESISA Debate Club</span></footer>
    {current && <div className="lightbox" role="dialog" aria-modal="true" aria-label="Aperçu de la photo" onClick={() => setActiveIndex(null)}>
      <button className="lightbox-close" onClick={() => setActiveIndex(null)} aria-label="Fermer"><X /></button>
      <div className="lightbox-zoom" onClick={(event) => event.stopPropagation()} aria-label="Commandes de zoom">
        <button type="button" onClick={() => setZoomLevel(zoom - 0.5)} disabled={zoom <= 1} aria-label="Dézoomer"><ZoomOut size={18} /></button>
        <span aria-live="polite">{Math.round(zoom * 100)}%</span>
        <button type="button" onClick={() => setZoomLevel(zoom + 0.5)} disabled={zoom >= 4} aria-label="Zoomer"><ZoomIn size={18} /></button>
        <button type="button" onClick={resetZoom} disabled={zoom === 1} aria-label="Réinitialiser le zoom"><RotateCcw size={16} /></button>
      </div>
      <button className="lightbox-arrow lightbox-arrow--left" onClick={(event) => { event.stopPropagation(); showPhoto(-1) }} aria-label="Photo précédente"><ChevronLeft /></button>
      {cloudName && <div className="lightbox-stage">
        <img className="lightbox-preview" src={imageUrl(current.id, 780)} alt="" aria-hidden="true" draggable="false" style={{ transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})` }} />
        <img className={`lightbox-image ${zoom > 1 ? 'lightbox-image--zoomed' : ''} ${loadedPhotoId === current.id ? 'lightbox-image--loaded' : ''}`} src={imageUrl(current.id, 1800)} alt={current.alt} draggable="false" decoding="async" fetchPriority="high" style={{ transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})` }} onLoad={() => setLoadedPhotoId(current.id)} onClick={(event) => event.stopPropagation()} onDoubleClick={() => setZoomLevel(zoom > 1 ? 1 : 2)} onWheel={onImageWheel} onPointerDown={onImagePointerDown} onPointerMove={onImagePointerMove} onPointerUp={onImagePointerUp} onPointerCancel={onImagePointerUp} />
      </div>}
      <span className="lightbox-hint" aria-hidden="true">Balayer pour changer · pincer pour zoomer</span>
      <div className="lightbox-caption" onClick={(event) => event.stopPropagation()}><span>{String(activeIndex + 1).padStart(2, '0')} / 28 · UEMF Talks Saison 4</span><div><button className={`gallery-like gallery-like--large ${liked.includes(current.id) ? 'is-liked' : ''}`} onClick={() => toggleLike(current.id)} aria-pressed={liked.includes(current.id)} aria-label="Aimer cette photo" disabled={!likesReady || pendingLikes.includes(current.id)}><Heart size={18} fill={liked.includes(current.id) ? 'currentColor' : 'none'} /><span>{likeCounts[current.id] || 0}</span></button>{cloudName && <a className="hero-button" href={imageUrl(current.id, 0, true)} download onClick={() => { void recordAnalytics('download', current.id) }}><Download size={16} /> Télécharger</a>}</div></div>
      <button className="lightbox-arrow lightbox-arrow--right" onClick={(event) => { event.stopPropagation(); showPhoto(1) }} aria-label="Photo suivante"><ChevronRight /></button>
    </div>}
  </main>
}
