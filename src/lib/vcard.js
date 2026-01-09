function escapeVCard(value) {
  return String(value ?? '')
    .replace(/\\/g, '\\\\')
    .replace(/\n/g, '\\n')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
}

export function buildVCard(card) {
  const lines = ['BEGIN:VCARD', 'VERSION:3.0']

  const fullName = card.name?.trim()
  if (fullName) lines.push(`FN:${escapeVCard(fullName)}`)

  const org = card.company?.trim()
  if (org) lines.push(`ORG:${escapeVCard(org)}`)

  const title = card.title?.trim()
  if (title) lines.push(`TITLE:${escapeVCard(title)}`)

  const phone = card.phone?.trim()
  if (phone) lines.push(`TEL;TYPE=CELL:${escapeVCard(phone)}`)

  const email = card.email?.trim()
  if (email) lines.push(`EMAIL:${escapeVCard(email)}`)

  const url = card.website?.trim()
  if (url) lines.push(`URL:${escapeVCard(url)}`)

  lines.push('END:VCARD')
  return lines.join('\n')
}

export function downloadVCard(card) {
  const content = buildVCard(card)
  const blob = new Blob([content], { type: 'text/vcard;charset=utf-8' })
  const url = URL.createObjectURL(blob)

  const a = document.createElement('a')
  a.href = url
  const safeName = (card.name?.trim() || 'contacto').replace(/[^a-z0-9_-]+/gi, '_')
  a.download = `${safeName}.vcf`
  document.body.appendChild(a)
  a.click()
  a.remove()

  setTimeout(() => URL.revokeObjectURL(url), 500)
}
