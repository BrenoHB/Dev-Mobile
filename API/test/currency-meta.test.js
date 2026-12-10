import { describe, expect, it } from 'vitest'

import { currencyMeta } from '../src/lib/currency-meta'

describe('currencyMeta', () => {
  it('mantém nome e símbolo das moedas que o app já tinha', () => {
    expect(currencyMeta('USD')).toEqual({ name: 'Dólar', symbol: 'US$', country: 'US' })
    expect(currencyMeta('JPY')).toEqual({ name: 'Iene', symbol: '¥', country: 'JP' })
  })

  it('usa EU como país do euro', () => {
    expect(currencyMeta('EUR').country).toBe('EU')
  })

  it('traduz as outras moedas para o português', () => {
    expect(currencyMeta('AED')).toMatchObject({ name: 'Dirham dos Emirados Árabes Unidos', country: 'AE' })
  })

  it('dá nome em português às libras que o Intl não conhece', () => {
    expect(currencyMeta('GGP')).toEqual({ name: 'Libra de Guernsey', symbol: '£', country: 'GG' })
    expect(currencyMeta('IMP')).toEqual({ name: 'Libra da Ilha de Man', symbol: '£', country: 'IM' })
    expect(currencyMeta('JEP')).toEqual({ name: 'Libra de Jersey', symbol: '£', country: 'JE' })
  })

  it('não dá país para moedas de vários países', () => {
    expect(currencyMeta('XOF').country).toBeNull()
  })
})
