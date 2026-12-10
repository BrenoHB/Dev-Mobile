import request from 'supertest'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { app } from '../src/app'
import { signToken } from '../src/lib/jwt'
import { getCurrencies } from '../src/services/currency-service'
import { callsOn, resetFake, respond } from './helpers/fake-supabase.js'

vi.mock('../src/lib/supabase', () => import('./helpers/fake-supabase.js'))
vi.mock('../src/services/currency-service', async importOriginal => ({
  ...(await importOriginal()),
  getCurrencies: vi.fn(),
}))

const auth = { Authorization: `Bearer ${signToken(7)}` }

function quotes(rates) {
  vi.mocked(getCurrencies).mockResolvedValue({
    updatedAt: '2026-12-10',
    currencies: [{ code: 'BRL', rate: 1 }, ...Object.entries(rates).map(([code, rate]) => ({ code, rate }))],
  })
}

const deposit = valor => ({ tipo: 'deposito', valor_brl: valor, moeda_codigo: null, quantidade: null })
const purchase = (code, valor, quantidade) => ({ tipo: 'compra', valor_brl: valor, moeda_codigo: code, quantidade })
const sale = (code, valor, quantidade) => ({ tipo: 'venda', valor_brl: valor, moeda_codigo: code, quantidade })
const rows = data => ({ data, error: null })
const ok = { data: null, error: null }

function inserts(table = 'carteira_movimentos') {
  return callsOn(table)
    .flatMap(query => query.calls)
    .filter(([method]) => method === 'insert')
    .map(([, row]) => row)
}

beforeEach(() => {
  resetFake()
  quotes({ USD: 5.5, EUR: 6 })
  vi.setSystemTime(new Date('2026-12-10T15:00:00Z'))
})

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
})

describe('GET /wallet', () => {
  it('soma os depósitos, desconta as compras e agrupa as moedas', async () => {
    respond(
      rows([
        deposit('1000.00'),
        deposit(500),
        purchase('USD', '550.00', '100.00'),
        purchase('EUR', '300.00', '50.00'),
        purchase('USD', 110, '20.00'),
      ]),
    )

    const res = await request(app).get('/wallet').set(auth)

    expect(res.status).toBe(200)
    expect(res.body).toEqual({
      balance: 540,
      holdings: [
        { currency: 'EUR', amount: 50 },
        { currency: 'USD', amount: 120 },
      ],
    })
    expect(callsOn('carteira_movimentos')[0].calls).toContainEqual(['eq', 'usuario_id', 7])
  })

  it('soma as vendas ao saldo, desconta das moedas e esconde moeda zerada', async () => {
    respond(
      rows([
        deposit('1000.00'),
        purchase('USD', '550.00', '100.00'),
        sale('USD', '330.00', '60.00'),
        purchase('EUR', '330.00', '55.00'),
        purchase('JPY', '10.00', '270.00'),
        sale('JPY', '10.00', '270.00'),
      ]),
    )

    const res = await request(app).get('/wallet').set(auth)

    expect(res.body).toEqual({
      balance: 450,
      holdings: [
        { currency: 'EUR', amount: 55 },
        { currency: 'USD', amount: 40 },
      ],
    })
  })

  it('devolve carteira vazia para quem não tem movimentos', async () => {
    respond(rows([]))

    const res = await request(app).get('/wallet').set(auth)

    expect(res.body).toEqual({ balance: 0, holdings: [] })
  })

  it('exige login', async () => {
    const res = await request(app).get('/wallet')

    expect(res.status).toBe(401)
  })
})

describe('POST /wallet/deposits', () => {
  it('grava o depósito e devolve a carteira', async () => {
    respond(ok, rows([deposit('1000.00')]))

    const res = await request(app).post('/wallet/deposits').set(auth).send({ amount: 1000 })

    expect(res.status).toBe(201)
    expect(res.body).toEqual({ balance: 1000, holdings: [] })
    expect(inserts()).toEqual([{ usuario_id: 7, tipo: 'deposito', valor_brl: 1000 }])
  })

  it.each([0, 'abc'])('recusa o valor %s', async amount => {
    const res = await request(app).post('/wallet/deposits').set(auth).send({ amount })

    expect(res.status).toBe(400)
    expect(res.body.fields.amount).toBe('Informe um valor maior que zero')
    expect(inserts()).toEqual([])
  })

  it('recusa depósito acima de R$ 1.000.000,00', async () => {
    const res = await request(app).post('/wallet/deposits').set(auth).send({ amount: 1000000.01 })

    expect(res.status).toBe(400)
    expect(res.body.fields.amount).toBe('O valor máximo por depósito é R$ 1.000.000,00')
    expect(inserts()).toEqual([])
  })
})

describe('POST /wallet/purchases', () => {
  it('compra pela cotação da API e devolve a carteira', async () => {
    respond(rows([deposit('1000.00')]), ok, rows({}), rows([deposit('1000.00'), purchase('USD', '550.00', '100.00')]))

    const res = await request(app).post('/wallet/purchases').set(auth).send({ currency: 'usd', amount: 550 })

    expect(res.status).toBe(201)
    expect(res.body).toEqual({ balance: 450, holdings: [{ currency: 'USD', amount: 100 }] })
    expect(inserts()).toEqual([
      { usuario_id: 7, tipo: 'compra', valor_brl: 550, moeda_codigo: 'USD', quantidade: 100, taxa: 5.5 },
    ])
  })

  it('registra a compra no diário como "Conversão Exchanger"', async () => {
    respond(rows([deposit('1000.00')]), ok, rows({}), rows([]))

    await request(app).post('/wallet/purchases').set(auth).send({ currency: 'USD', amount: 550 })

    expect(inserts('trocas')).toEqual([
      {
        usuario_id: 7,
        tipo: 'compra',
        moeda_codigo: 'USD',
        valor: 100,
        taxa: 5.5,
        descricao: 'Conversão Exchanger',
        data_troca: '2026-12-10',
        origem: 'carteira',
      },
    ])
  })

  it('usa a data de Brasília no diário', async () => {
    vi.setSystemTime(new Date('2026-12-11T01:30:00Z'))
    respond(rows([deposit('1000.00')]), ok, rows({}), rows([]))

    await request(app).post('/wallet/purchases').set(auth).send({ currency: 'USD', amount: 550 })

    expect(inserts('trocas')[0].data_troca).toBe('2026-12-10')
  })

  it('mantém a compra se o registro no diário falhar', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    respond(
      rows([deposit('1000.00')]),
      ok,
      { data: null, error: { message: 'falhou' } },
      rows([deposit('1000.00'), purchase('USD', '550.00', '100.00')]),
    )

    const res = await request(app).post('/wallet/purchases').set(auth).send({ currency: 'USD', amount: 550 })

    expect(res.status).toBe(201)
    expect(res.body).toEqual({ balance: 450, holdings: [{ currency: 'USD', amount: 100 }] })
  })

  it('arredonda a quantidade em 2 casas', async () => {
    quotes({ USD: 5.6957 })
    respond(rows([deposit('1000.00')]), ok, rows({}), rows([]))

    await request(app).post('/wallet/purchases').set(auth).send({ currency: 'USD', amount: 100 })

    expect(inserts()[0].quantidade).toBe(17.56)
  })

  it('recusa compra maior que o saldo', async () => {
    respond(rows([deposit('100.00')]))

    const res = await request(app).post('/wallet/purchases').set(auth).send({ currency: 'USD', amount: 100.01 })

    expect(res.status).toBe(400)
    expect(res.body).toEqual({ message: 'Saldo insuficiente' })
    expect(inserts()).toEqual([])
    expect(inserts('trocas')).toEqual([])
  })

  it.each([
    [{ currency: 'BRL', amount: 10 }, 'currency', 'Escolha uma moeda diferente do real'],
    [{ currency: 'euro', amount: 10 }, 'currency', 'Moeda inválida'],
    [{ currency: 'XYZ', amount: 10 }, 'currency', 'Moeda não disponível'],
    [{ currency: 'USD', amount: 0 }, 'amount', 'Informe um valor maior que zero'],
  ])('recusa %o', async (body, field, message) => {
    const res = await request(app).post('/wallet/purchases').set(auth).send(body)

    expect(res.status).toBe(400)
    expect(res.body.fields[field]).toBe(message)
    expect(inserts()).toEqual([])
  })

  it('recusa valor que não compra nem 0,01 da moeda', async () => {
    quotes({ KWD: 30000 })

    const res = await request(app).post('/wallet/purchases').set(auth).send({ currency: 'KWD', amount: 0.01 })

    expect(res.status).toBe(400)
    expect(res.body.fields.amount).toBe('Valor muito baixo para essa moeda')
    expect(inserts()).toEqual([])
  })
})

describe('POST /wallet/exchanges', () => {
  const hasDollars = rows([deposit('1000.00'), purchase('USD', '550.00', '100.00')])
  const afterExchange = rows([
    deposit('1000.00'),
    purchase('USD', '550.00', '100.00'),
    sale('USD', '330.00', '60.00'),
    purchase('EUR', '330.00', '55.00'),
  ])

  it('troca dólar por euro passando pelo real, numa gravação só', async () => {
    respond(hasDollars, ok, rows({}), rows({}), afterExchange)

    const res = await request(app).post('/wallet/exchanges').set(auth).send({ from: 'usd', to: 'eur', amount: 60 })

    expect(res.status).toBe(201)
    expect(res.body).toEqual({
      balance: 450,
      holdings: [
        { currency: 'EUR', amount: 55 },
        { currency: 'USD', amount: 40 },
      ],
    })
    expect(inserts()).toEqual([
      [
        { usuario_id: 7, tipo: 'venda', valor_brl: 330, moeda_codigo: 'USD', quantidade: 60, taxa: 5.5 },
        { usuario_id: 7, tipo: 'compra', valor_brl: 330, moeda_codigo: 'EUR', quantidade: 55, taxa: 6 },
      ],
    ])
  })

  it('registra a venda e a compra no diário', async () => {
    respond(hasDollars, ok, rows({}), rows({}), rows([]))

    await request(app).post('/wallet/exchanges').set(auth).send({ from: 'USD', to: 'EUR', amount: 60 })

    const diary = { usuario_id: 7, descricao: 'Conversão Exchanger', data_troca: '2026-12-10', origem: 'carteira' }
    expect(inserts('trocas')).toEqual([
      { ...diary, tipo: 'venda', moeda_codigo: 'USD', valor: 60, taxa: 5.5 },
      { ...diary, tipo: 'compra', moeda_codigo: 'EUR', valor: 55, taxa: 6 },
    ])
  })

  it('troca de volta para real gravando só a venda', async () => {
    respond(hasDollars, ok, rows({}), rows([]))

    const res = await request(app).post('/wallet/exchanges').set(auth).send({ from: 'USD', to: 'BRL', amount: 10 })

    expect(res.status).toBe(201)
    expect(inserts()).toEqual([
      [{ usuario_id: 7, tipo: 'venda', valor_brl: 55, moeda_codigo: 'USD', quantidade: 10, taxa: 5.5 }],
    ])
  })

  it('recusa trocar mais do que tem da moeda', async () => {
    respond(hasDollars)

    const res = await request(app).post('/wallet/exchanges').set(auth).send({ from: 'USD', to: 'EUR', amount: 100.01 })

    expect(res.status).toBe(400)
    expect(res.body).toEqual({ message: 'Saldo insuficiente em USD' })
    expect(inserts()).toEqual([])
    expect(inserts('trocas')).toEqual([])
  })

  it.each([
    [{ from: 'BRL', to: 'USD', amount: 10 }, 'from', 'Escolha uma moeda diferente do real'],
    [{ from: 'USD', to: 'USD', amount: 10 }, 'to', 'Escolha moedas diferentes'],
    [{ from: 'ABC', to: 'EUR', amount: 10 }, 'from', 'Moeda não disponível'],
    [{ from: 'USD', to: 'XYZ', amount: 10 }, 'to', 'Moeda não disponível'],
    [{ from: 'USD', to: 'EUR', amount: 0 }, 'amount', 'Informe um valor maior que zero'],
  ])('recusa %o', async (body, field, message) => {
    const res = await request(app).post('/wallet/exchanges').set(auth).send(body)

    expect(res.status).toBe(400)
    expect(res.body.fields[field]).toBe(message)
    expect(inserts()).toEqual([])
  })

  it('recusa valor que não compra nem 0,01 da moeda', async () => {
    quotes({ USD: 5.5, KWD: 30000 })

    const res = await request(app).post('/wallet/exchanges').set(auth).send({ from: 'USD', to: 'KWD', amount: 0.01 })

    expect(res.status).toBe(400)
    expect(res.body.fields.amount).toBe('Valor muito baixo para essa moeda')
  })

  it('exige login', async () => {
    const res = await request(app).post('/wallet/exchanges').send({ from: 'USD', to: 'EUR', amount: 10 })

    expect(res.status).toBe(401)
  })
})
