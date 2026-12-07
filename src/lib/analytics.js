import { supabase } from './supabase'

function uuid() {
  return crypto.randomUUID?.() || 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (char) => {
    const random = Math.random() * 16 | 0
    return (char === 'x' ? random : (random & 0x3 | 0x8)).toString(16)
  })
}

function storedId(storage, key) {
  try {
    const current = storage.getItem(key)
    if (current) return current
    const next = uuid()
    storage.setItem(key, next)
    return next
  } catch { return uuid() }
}

export async function recordAnalytics(eventType, eventKey, { oncePerSession = false } = {}) {
  if (!supabase) return
  const visitorId = storedId(localStorage, 'club-analytics-visitor')
  const sessionId = storedId(sessionStorage, 'club-analytics-session')
  if (oncePerSession) {
    const eventKeyForSession = `club-analytics:${eventType}:${eventKey}`
    try {
      if (sessionStorage.getItem(eventKeyForSession)) return
      sessionStorage.setItem(eventKeyForSession, '1')
    } catch { /* Count the event even when storage is unavailable. */ }
  }
  const { error } = await supabase.rpc('record_site_analytics', {
    p_event_type: eventType,
    p_event_key: eventKey,
    p_visitor_id: visitorId,
    p_session_id: sessionId,
  })
  if (error && import.meta.env.DEV) console.warn('Analytics event was not saved:', error.message)
}
