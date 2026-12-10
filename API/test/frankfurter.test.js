import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { fetchLatestFromBRL, fetchRateOn, fetchSeries } from '../src/lib/frankfurter'

const fetchMock = vi.fn()

function reply(body, { ok = true, status = 200 } = {}) {
  fetchMock.mockResolvedValueOnce({ ok, status, json: async () => body })
}

function calledUrl() {
  return new URL(fetchMock.mock.calls[0][0])
}

beforeEach(() => {
  fetchMock.mockReset()
  vi.stubGlobal('fetch', fetchMock)
})

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('fetchLatestFromBRL', () => {
  it('pede as cotações a partir do real e devolve moeda, taxa e data', async () => {
    reply([{ date: '2026-12-09', base: 'BRL', quote: 'USD', rate: 0.17488 }])

    expect(await fetchLatestFromBRL()).toEqual([{ quote: 'USD', rate: 0.17488, date: '2026-12-09' }])
    expect(calledUrl().pathname).toBe('/v2/rates')
    expect(calledUrl().searchParams.get('base')).toBe('BRL')
  })

  it('passa um sinal de tempo limite para o fetch', async () => {
    reply([])

    await fetchLatestFromBRL()

    expect(fetchMock.mock.calls[0][1].signal).toBeInstanceOf(AbortSignal)
  })
})

describe('fetchSeries', () => {
  it('pede a série semanal e devolve data e taxa', async () => {
    reply([{ date: '2025-12-08', base: 'USD', quote: 'BRL', rate: 5.43 }])

    const series = await fetchSeries({ base: 'USD', quote: 'BRL', from: '2025-12-09', weekly: true })

    expect(series).toEqual([{ date: '2025-12-08', rate: 5.43 }])
    const params = calledUrl().searchParams
    expect(params.get('base')).toBe('USD')
    expect(params.get('quotes')).toBe('BRL')
    expect(params.get('from')).toBe('2025-12-09')
    expect(params.get('group')).toBe('week')
  })

  it('não agrupa por semana quando weekly é falso', async () => {
    reply([])

    await fetchSeries({ base: 'USD', quote: 'BRL', from: '2026-11-09', weekly: false })

    expect(calledUrl().searchParams.has('group')).toBe(false)
  })
})

describe('fetchRateOn', () => {
  it('pede a cotação de um dia e devolve data e taxa', async () => {
    reply([{ date: '2015-03-10', base: 'USD', quote: 'BRL', rate: 3.1123 }])

    expect(await fetchRateOn({ base: 'USD', quote: 'BRL', date: '2015-03-10' })).toEqual({
      date: '2015-03-10',
      rate: 3.1123,
    })
    const params = calledUrl().searchParams
    expect(params.get('base')).toBe('USD')
    expect(params.get('quotes')).toBe('BRL')
    expect(params.get('date')).toBe('2015-03-10')
  })

  it('devolve null quando a Frankfurter não tem o dia', async () => {
    reply([])

    expect(await fetchRateOn({ base: 'USD', quote: 'BRL', date: '1990-01-01' })).toBeNull()
  })
})

describe('erros', () => {
  it('rejeita quando a Frankfurter responde com erro', async () => {
    reply({ message: 'invalid base' }, { ok: false, status: 422 })

    await expect(fetchSeries({ base: 'ZZZ', quote: 'BRL', from: '2026-11-09', weekly: false })).rejects.toThrow()
  })
})
