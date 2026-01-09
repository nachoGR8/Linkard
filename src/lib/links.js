export function normalizeUrl(url) {
  const value = (url ?? '').trim()
  if (!value) return ''
  if (value.startsWith('http://') || value.startsWith('https://')) return value
  return `https://${value}`
}

export function phoneToWhatsApp(phone) {
  const digits = String(phone ?? '').replace(/\D/g, '')
  if (!digits) return ''
  return `https://wa.me/${digits}`
}
