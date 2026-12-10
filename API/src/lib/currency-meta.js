// Nome em português, símbolo e país (para a bandeira) de cada moeda.

// As 15 moedas que o app já tinha mantêm os nomes e símbolos de exchanger/data/currencies.ts
const APP_CURRENCIES = {
  BRL: { name: 'Real', symbol: 'R$' },
  USD: { name: 'Dólar', symbol: 'US$' },
  EUR: { name: 'Euro', symbol: '€' },
  GBP: { name: 'Libra', symbol: '£' },
  JPY: { name: 'Iene', symbol: '¥' },
  CAD: { name: 'Dólar canadense', symbol: 'CA$' },
  AUD: { name: 'Dólar australiano', symbol: 'A$' },
  CHF: { name: 'Franco suíço', symbol: 'CHF' },
  MXN: { name: 'Peso mexicano', symbol: 'MX$' },
  ARS: { name: 'Peso argentino', symbol: 'ARS$' },
  CLP: { name: 'Peso chileno', symbol: 'CLP$' },
  CNY: { name: 'Yuan chinês', symbol: '¥' },
  KRW: { name: 'Won sul-coreano', symbol: '₩' },
  INR: { name: 'Rúpia indiana', symbol: '₹' },
  ZAR: { name: 'Rand sul-africano', symbol: 'R' },
}

// Moedas que o Intl do Node não conhece
const EXTRA_CURRENCIES = {
  GGP: { name: 'Libra de Guernsey', symbol: '£' },
  IMP: { name: 'Libra da Ilha de Man', symbol: '£' },
  JEP: { name: 'Libra de Jersey', symbol: '£' },
}

// Moedas usadas por vários países: sem uma bandeira só
const NO_COUNTRY = new Set(['XAF', 'XOF', 'XPF', 'XCD', 'XCG'])

const displayNames = new Intl.DisplayNames(['pt-BR'], { type: 'currency' })

function capitalize(text) {
  return text.charAt(0).toUpperCase() + text.slice(1)
}

function intlSymbol(code) {
  const parts = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: code }).formatToParts(1)
  return parts.find((part) => part.type === 'currency')?.value ?? code
}

function countryOf(code) {
  if (NO_COUNTRY.has(code)) return null
  if (code === 'EUR') return 'EU'
  return code.slice(0, 2)
}

export function currencyMeta(code) {
  const known = APP_CURRENCIES[code] ?? EXTRA_CURRENCIES[code]
  return {
    name: known?.name ?? capitalize(displayNames.of(code)),
    symbol: known?.symbol ?? intlSymbol(code),
    country: countryOf(code),
  }
}
