const MONTHS = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez']

export function formatNumber(value: number, decimals = 2) {
  const [whole, fraction] = value.toFixed(decimals).split('.')
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, '.')
  return fraction ? `${grouped},${fraction}` : grouped
}

export function parseNumber(text: string) {
  const clean = text.trim()
  const dots = clean.split('.').length - 1
  const normalized = clean.includes(',')
    ? clean.replace(/\./g, '').replace(',', '.')
    : dots === 1
      ? clean
      : clean.replace(/\./g, '')
  const value = Number(normalized)
  return Number.isFinite(value) ? value : 0
}

// Lida pelas partes porque new Date('2026-12-09') no Brasil vira 08/12 às 21h
function dateParts(iso: string) {
  const [year, month, day] = iso.slice(0, 10).split('-')
  return { year, month, day }
}

export function formatDate(iso: string) {
  const { year, month, day } = dateParts(iso)
  return `${day} ${MONTHS[Number(month) - 1]} ${year}`
}

export function formatDayMonth(iso: string) {
  const { month, day } = dateParts(iso)
  return `${day}/${month}`
}

export function formatMonthYear(iso: string) {
  const { year, month } = dateParts(iso)
  return `${MONTHS[Number(month) - 1]}/${year.slice(2)}`
}

export function isoToBrDate(iso: string) {
  const { year, month, day } = dateParts(iso)
  return `${day}/${month}/${year}`
}

export function maskDate(text: string) {
  const digits = text.replace(/\D/g, '').slice(0, 8)
  return [digits.slice(0, 2), digits.slice(2, 4), digits.slice(4)].filter(Boolean).join('/')
}

// DD/MM/AAAA → AAAA-MM-DD, ou null se a data não existir
export function parseBrDate(text: string) {
  const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(text)
  if (!match) return null
  const iso = `${match[3]}-${match[2]}-${match[1]}`
  const date = new Date(`${iso}T00:00:00Z`)
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(iso) ? iso : null
}

export function todayISO() {
  const now = new Date()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${now.getFullYear()}-${month}-${day}`
}
