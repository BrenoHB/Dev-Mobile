import request from 'supertest'
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'

import { app } from '../src/app'
import { FIAT_CODES } from '../src/lib/fiat-codes'
import { clearCurrencyCache, periodStart } from '../src/services/currency-service'

const fetchMock = vi.fn()

// Responde como a Frankfurter, escolhendo a resposta pela URL pedida
function frankfurter({ latest = [], series = [] }) {
  fetchMock.mockImplementation(async (url) => {
    const body = new URL(url).searchParams.has('quotes') ? series : latest
    return { ok: true, status: 200, json: async () => body }
  })
}

beforeAll(() => {
  vi.setSystemTime(new Date('2026-12-09T12:00:00Z'))
})

afterAll(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

beforeEach(() => {
  clearCurrencyCache()
  fetchMock.mockReset()
  vi.stubGlobal('fetch', fetchMock)
})

describe('periodStart', () => {
  it('volta no tempo conforme o período', () => {
    expect(periodStart('7D', '2026-12-09')).toBe('2026-12-02')
    expect(periodStart('30D', '2026-12-09')).toBe('2026-11-09')
    expect(periodStart('6M', '2026-12-09')).toBe('2026-06-09')
    expect(periodStart('1A', '2026-12-09')).toBe('2025-12-09')
  })
})

describe('lista salva de moedas', () => {
  it('tem as 159 moedas comuns, sem cripto e sem unidades contábeis', () => {
    expect(FIAT_CODES).toHaveLength(159)
    expect(FIAT_CODES).toEqual(expect.arrayContaining(['BRL', 'USD', 'EUR', 'JPY', 'XCG']))
    expect(FIAT_CODES).not.toContain('BTC')
    expect(FIAT_CODES).not.toContain('XDR')
    expect(FIAT_CODES).not.toContain('CMD')
  })
})

describe('GET /currencies', () => {
  const latest = [
    { date: '2026-12-09', base: 'BRL', quote: 'USD', rate: 0.2 },
    { date: '2026-12-08', base: 'BRL', quote: 'EUR', rate: 0.16 },
    { date: '2026-12-09', base: 'BRL', quote: 'BRL', rate: 1 },
    { date: '2026-12-09', base: 'BRL', quote: 'BTC', rate: 0.0000021 },
    { date: '2026-12-09', base: 'BRL', quote: 'XDR', rate: 0.13 },
  ]

  it('devolve as moedas comuns com cotação em reais, em ordem de nome', async () => {
    frankfurter({ latest })

    const response = await request(app).get('/currencies')

    expect(response.status).toBe(200)
    expect(response.body.updatedAt).toBe('2026-12-09')
    expect(response.body.currencies.map((c) => c.code)).toEqual(['USD', 'EUR', 'BRL'])
    expect(response.body.currencies[0]).toEqual({
      code: 'USD',
      name: 'Dólar',
      symbol: 'US$',
      country: 'US',
      rate: 5,
      rateDate: '2026-12-09',
    })
    expect(response.body.currencies[1]).toMatchObject({ code: 'EUR', rate: 6.25, rateDate: '2026-12-08' })
    expect(response.body.currencies[2]).toMatchObject({ code: 'BRL', rate: 1, rateDate: '2026-12-09' })
  })

  it('usa a lista salva e só pede as cotações à Frankfurter', async () => {
    frankfurter({ latest })

    await request(app).get('/currencies')

    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(new URL(fetchMock.mock.calls[0][0]).pathname).toBe('/v2/rates')
  })

  it('guarda a resposta e não chama a Frankfurter de novo', async () => {
    frankfurter({ latest })

    await request(app).get('/currencies')
    await request(app).get('/currencies')

    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('responde 502 quando a Frankfurter falha e não há nada guardado', async () => {
    vi.spyOn(console, 'error').mockImplementationOnce(() => {})
    fetchMock.mockRejectedValue(new Error('rede fora do ar'))

    const response = await request(app).get('/currencies')

    expect(response.status).toBe(502)
    expect(response.body).toEqual({ message: 'Não foi possível obter as cotações agora' })
  })
})

describe('GET /rates/history', () => {
  it('pede à Frankfurter quanto vale 1 moeda de destino na de origem', async () => {
    frankfurter({ series: [{ date: '2026-06-08', base: 'USD', quote: 'BRL', rate: 5.1 }] })

    const response = await request(app).get('/rates/history?from=BRL&to=USD&period=6M')

    expect(response.status).toBe(200)
    expect(response.body).toEqual({
      from: 'BRL',
      to: 'USD',
      period: '6M',
      points: [{ date: '2026-06-08', rate: 5.1 }],
    })
    const params = new URL(fetchMock.mock.calls[0][0]).searchParams
    expect(params.get('base')).toBe('USD')
    expect(params.get('quotes')).toBe('BRL')
    expect(params.get('from')).toBe('2026-06-09')
    expect(params.get('group')).toBe('week')
  })

  it('não agrupa por semana nos períodos curtos', async () => {
    frankfurter({ series: [] })

    await request(app).get('/rates/history?from=BRL&to=USD&period=30D')

    expect(new URL(fetchMock.mock.calls[0][0]).searchParams.has('group')).toBe(false)
  })

  it('devolve uma lista vazia quando a Frankfurter não tem pontos', async () => {
    frankfurter({ series: [] })

    const response = await request(app).get('/rates/history?from=BRL&to=USD&period=7D')

    expect(response.status).toBe(200)
    expect(response.body.points).toEqual([])
  })

  it('recusa moedas iguais', async () => {
    const response = await request(app).get('/rates/history?from=BRL&to=BRL&period=7D')

    expect(response.status).toBe(400)
    expect(response.body.fields.to).toBe('Escolha moedas diferentes')
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('recusa período desconhecido', async () => {
    const response = await request(app).get('/rates/history?from=BRL&to=USD&period=2A')

    expect(response.status).toBe(400)
    expect(response.body.fields.period).toBe('Período inválido')
  })

  it('recusa código de moeda inválido', async () => {
    const response = await request(app).get('/rates/history?from=xx&to=USD&period=7D')

    expect(response.status).toBe(400)
    expect(response.body.fields.from).toBe('Moeda inválida')
  })
})

describe('GET /rates/day', () => {
  const day = [{ date: '2015-03-10', base: 'USD', quote: 'BRL', rate: 3.1123 }]

  it('devolve quanto 1 unidade da moeda valia em reais naquele dia', async () => {
    frankfurter({ series: day })

    const response = await request(app).get('/rates/day?currency=usd&date=2015-03-10')

    expect(response.status).toBe(200)
    expect(response.body).toEqual({ currency: 'USD', date: '2015-03-10', rate: 3.1123 })
    const params = new URL(fetchMock.mock.calls[0][0]).searchParams
    expect(params.get('base')).toBe('USD')
    expect(params.get('quotes')).toBe('BRL')
    expect(params.get('date')).toBe('2015-03-10')
  })

  it('guarda a resposta e não chama a Frankfurter de novo', async () => {
    frankfurter({ series: day })

    await request(app).get('/rates/day?currency=USD&date=2015-03-10')
    await request(app).get('/rates/day?currency=USD&date=2015-03-10')

    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('responde 404 quando não há cotação para a data', async () => {
    frankfurter({ series: [] })

    const response = await request(app).get('/rates/day?currency=USD&date=1990-01-01')

    expect(response.status).toBe(404)
    expect(response.body).toEqual({ message: 'Sem cotação para essa data' })
  })

  it('recusa o real', async () => {
    const response = await request(app).get('/rates/day?currency=BRL&date=2015-03-10')

    expect(response.status).toBe(400)
    expect(response.body.fields.currency).toBe('Escolha uma moeda diferente do real')
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('recusa data que não existe', async () => {
    const response = await request(app).get('/rates/day?currency=USD&date=2015-02-30')

    expect(response.status).toBe(400)
    expect(response.body.fields.date).toBe('Data inválida')
  })
})
