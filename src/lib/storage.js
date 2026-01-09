const STORAGE_KEY = 'tarjetas_mvp_v1'

function safeJsonParse(value, fallback) {
  try {
    return JSON.parse(value)
  } catch {
    return fallback
  }
}

export function loadAppState() {
  const raw = localStorage.getItem(STORAGE_KEY)
  const state = safeJsonParse(raw, null)

  if (!state || typeof state !== 'object') {
    return { cardsById: {}, currentCardId: null }
  }

  return {
    cardsById: state.cardsById ?? {},
    currentCardId: state.currentCardId ?? null,
  }
}

export function saveAppState(nextState) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(nextState))
}

export function getCurrentCard() {
  const state = loadAppState()
  if (!state.currentCardId) return null
  return state.cardsById[state.currentCardId] ?? null
}

export function getCardById(cardId) {
  const state = loadAppState()
  return state.cardsById[cardId] ?? null
}

export function upsertCard(card) {
  const state = loadAppState()
  const cardsById = { ...state.cardsById, [card.id]: card }
  const nextState = { ...state, cardsById, currentCardId: card.id }
  saveAppState(nextState)
  return card
}

export function setCurrentCardId(cardId) {
  const state = loadAppState()
  const nextState = { ...state, currentCardId: cardId }
  saveAppState(nextState)
}

export function clearSession() {
  const state = loadAppState()
  const nextState = { ...state, currentCardId: null }
  saveAppState(nextState)
}

export function createNewCardId() {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) return crypto.randomUUID()
  return `${Date.now()}_${Math.random().toString(16).slice(2)}`
}
