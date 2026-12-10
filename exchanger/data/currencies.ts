export type Currency = {
  code: string
  name: string
  symbol: string
  country: string | null
  rate: number
  rateDate: string
}

export function convert(amount: number, from: Currency, to: Currency) {
  return (amount * from.rate) / to.rate
}

// 1 unidade de "to" em "from": BRL → USD dá 5,71 (1 USD = 5,71 BRL)
export function pairRate(from: Currency, to: Currency) {
  return to.rate / from.rate
}

export function pairDate(from: Currency, to: Currency) {
  return from.rateDate < to.rateDate ? from.rateDate : to.rateDate
}
