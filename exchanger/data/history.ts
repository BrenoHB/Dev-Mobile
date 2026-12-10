export type Period = '7D' | '30D' | '6M' | '1A'

export const periods: Period[] = ['7D', '30D', '6M', '1A']

export const periodLabels: Record<Period, string> = {
  '7D': '7 dias',
  '30D': '30 dias',
  '6M': '6 meses',
  '1A': '12 meses',
}
