import request from 'supertest'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { app } from '../src/app'
import { signToken } from '../src/lib/jwt'
import { callsOn, resetFake, respond } from './helpers/fake-supabase.js'

vi.mock('../src/lib/supabase', () => import('./helpers/fake-supabase.js'))

beforeEach(resetFake)

const auth = { Authorization: `Bearer ${signToken(7)}` }

const tripRow = {
  id: 2,
  nome: 'Lisboa 2027',
  moeda_codigo: 'EUR',
  orcamento: 1200,
  criado_em: '2026-12-09T13:00:00Z',
}

const expenseRow = {
  id: 10,
  titulo: 'Jantar',
  categoria: 'Alimentação',
  valor: 68.5,
  criado_em: '2026-12-09T14:00:00Z',
}

const noTrip = { data: null, error: null }

describe('GET /trips', () => {
  it('lista as viagens da conta com o total gasto', async () => {
    // O Postgres pode devolver numeric como texto
    respond({
      data: [
        { ...tripRow, orcamento: '1200.00', despesas_viagem: [{ valor: '68.50' }, { valor: 31.5 }] },
        { ...tripRow, id: 3, nome: 'Tóquio', moeda_codigo: 'JPY', orcamento: 90000, despesas_viagem: [] },
      ],
      error: null,
    })

    const res = await request(app).get('/trips').set(auth)

    expect(res.status).toBe(200)
    expect(res.body).toEqual([
      { id: 2, name: 'Lisboa 2027', currency: 'EUR', budget: 1200, spent: 100, expenseCount: 2, createdAt: '2026-12-09T13:00:00Z' },
      { id: 3, name: 'Tóquio', currency: 'JPY', budget: 90000, spent: 0, expenseCount: 0, createdAt: '2026-12-09T13:00:00Z' },
    ])
    const calls = callsOn('viagens')[0].calls
    expect(calls).toContainEqual(['eq', 'usuario_id', 7])
    expect(calls).toContainEqual(['order', 'criado_em', { ascending: false }])
  })
})

describe('POST /trips', () => {
  const validTrip = { name: ' Lisboa 2027 ', currency: 'eur', budget: 1200 }

  it('cria a viagem com nome, moeda e orçamento', async () => {
    respond({ data: tripRow, error: null })

    const res = await request(app).post('/trips').set(auth).send(validTrip)

    expect(res.status).toBe(201)
    expect(res.body).toEqual({
      id: 2,
      name: 'Lisboa 2027',
      currency: 'EUR',
      budget: 1200,
      createdAt: '2026-12-09T13:00:00Z',
      expenses: [],
    })
    const insert = callsOn('viagens')[0].calls.find(([method]) => method === 'insert')
    expect(insert[1]).toEqual({ usuario_id: 7, nome: 'Lisboa 2027', moeda_codigo: 'EUR', orcamento: 1200 })
  })

  it('recusa nome, moeda e orçamento inválidos', async () => {
    const res = await request(app).post('/trips').set(auth).send({ name: ' ', currency: 'euro', budget: 0 })

    expect(res.status).toBe(400)
    expect(res.body.fields).toEqual({
      name: 'Informe o nome da viagem',
      currency: 'Moeda inválida',
      budget: 'Informe um valor maior que zero',
    })
  })

  it('recusa nome longo demais e o real como moeda', async () => {
    const res = await request(app).post('/trips').set(auth).send({ ...validTrip, name: 'a'.repeat(61), currency: 'BRL' })

    expect(res.body.fields).toEqual({
      name: 'O nome da viagem deve ter no máximo 60 caracteres',
      currency: 'Escolha uma moeda diferente do real',
    })
  })
})

describe('GET /trips/:id', () => {
  it('devolve a viagem da conta com as despesas', async () => {
    respond({ data: tripRow, error: null }, { data: [{ ...expenseRow, valor: '68.50' }], error: null })

    const res = await request(app).get('/trips/2').set(auth)

    expect(res.status).toBe(200)
    expect(res.body).toEqual({
      id: 2,
      name: 'Lisboa 2027',
      currency: 'EUR',
      budget: 1200,
      createdAt: '2026-12-09T13:00:00Z',
      expenses: [{ id: 10, title: 'Jantar', category: 'Alimentação', amount: 68.5, createdAt: '2026-12-09T14:00:00Z' }],
    })
    const trip = callsOn('viagens')[0].calls
    expect(trip).toContainEqual(['eq', 'id', 2])
    expect(trip).toContainEqual(['eq', 'usuario_id', 7])
    const expenses = callsOn('despesas_viagem')[0].calls
    expect(expenses).toContainEqual(['eq', 'viagem_id', 2])
    expect(expenses).toContainEqual(['order', 'criado_em', { ascending: false }])
  })

  it('devolve 404 quando a viagem não é da conta', async () => {
    respond(noTrip)

    const res = await request(app).get('/trips/99').set(auth)

    expect(res.status).toBe(404)
    expect(res.body).toEqual({ message: 'Viagem não encontrada' })
  })

  it('recusa id inválido', async () => {
    const res = await request(app).get('/trips/abc').set(auth)

    expect(res.status).toBe(400)
  })
})

describe('DELETE /trips/:id', () => {
  it('apaga a viagem da conta', async () => {
    respond({ data: [{ id: 2 }], error: null })

    const res = await request(app).delete('/trips/2').set(auth)

    expect(res.status).toBe(204)
    const calls = callsOn('viagens')[0].calls
    expect(calls).toContainEqual(['delete'])
    expect(calls).toContainEqual(['eq', 'id', 2])
    expect(calls).toContainEqual(['eq', 'usuario_id', 7])
  })

  it('devolve 404 quando a viagem não é da conta', async () => {
    respond({ data: [], error: null })

    const res = await request(app).delete('/trips/99').set(auth)

    expect(res.status).toBe(404)
    expect(res.body).toEqual({ message: 'Viagem não encontrada' })
  })
})

describe('POST /trips/:id/expenses', () => {
  const validExpense = { title: ' Jantar ', category: 'Alimentação', amount: 68.5 }

  it('lança a despesa na viagem escolhida', async () => {
    respond({ data: tripRow, error: null }, { data: expenseRow, error: null })

    const res = await request(app).post('/trips/2/expenses').set(auth).send(validExpense)

    expect(res.status).toBe(201)
    expect(res.body).toEqual({ id: 10, title: 'Jantar', category: 'Alimentação', amount: 68.5, createdAt: '2026-12-09T14:00:00Z' })
    expect(callsOn('viagens')[0].calls).toContainEqual(['eq', 'usuario_id', 7])
    const insert = callsOn('despesas_viagem')[0].calls.find(([method]) => method === 'insert')
    expect(insert[1]).toEqual({ viagem_id: 2, titulo: 'Jantar', categoria: 'Alimentação', valor: 68.5 })
  })

  it('devolve 404 quando a viagem não é da conta', async () => {
    respond(noTrip)

    const res = await request(app).post('/trips/99/expenses').set(auth).send(validExpense)

    expect(res.status).toBe(404)
    expect(res.body).toEqual({ message: 'Viagem não encontrada' })
  })

  it('recusa categoria fora da lista', async () => {
    const res = await request(app).post('/trips/2/expenses').set(auth).send({ ...validExpense, category: 'Lazer' })

    expect(res.status).toBe(400)
    expect(res.body.fields.category).toBe('Categoria inválida')
  })

  it('recusa nome vazio ou longo demais', async () => {
    const empty = await request(app).post('/trips/2/expenses').set(auth).send({ ...validExpense, title: ' ' })
    const long = await request(app).post('/trips/2/expenses').set(auth).send({ ...validExpense, title: 'a'.repeat(61) })

    expect(empty.body.fields.title).toBe('Informe o nome da despesa')
    expect(long.body.fields.title).toBe('O nome da despesa deve ter no máximo 60 caracteres')
  })
})

describe('DELETE /trips/:id/expenses/:expenseId', () => {
  it('apaga a despesa de uma viagem da conta', async () => {
    respond({ data: tripRow, error: null }, { data: [{ id: 10 }], error: null })

    const res = await request(app).delete('/trips/2/expenses/10').set(auth)

    expect(res.status).toBe(204)
    expect(callsOn('viagens')[0].calls).toContainEqual(['eq', 'usuario_id', 7])
    const calls = callsOn('despesas_viagem')[0].calls
    expect(calls).toContainEqual(['delete'])
    expect(calls).toContainEqual(['eq', 'id', 10])
    expect(calls).toContainEqual(['eq', 'viagem_id', 2])
  })

  it('devolve 404 quando a viagem não é da conta', async () => {
    respond(noTrip)

    const res = await request(app).delete('/trips/99/expenses/10').set(auth)

    expect(res.status).toBe(404)
    expect(res.body).toEqual({ message: 'Viagem não encontrada' })
    expect(callsOn('despesas_viagem')).toEqual([])
  })

  it('devolve 404 quando a despesa não é da viagem', async () => {
    respond({ data: tripRow, error: null }, { data: [], error: null })

    const res = await request(app).delete('/trips/2/expenses/99').set(auth)

    expect(res.status).toBe(404)
    expect(res.body).toEqual({ message: 'Despesa não encontrada' })
  })

  it('recusa id de despesa inválido', async () => {
    const res = await request(app).delete('/trips/2/expenses/abc').set(auth)

    expect(res.status).toBe(400)
  })
})

describe('sem login', () => {
  it.each([
    ['get', '/trips'],
    ['post', '/trips'],
    ['get', '/trips/2'],
    ['delete', '/trips/2'],
    ['post', '/trips/2/expenses'],
    ['delete', '/trips/2/expenses/10'],
  ])('%s %s devolve 401', async (method, path) => {
    const res = await request(app)[method](path)

    expect(res.status).toBe(401)
  })
})
