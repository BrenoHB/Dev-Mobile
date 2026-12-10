import request from 'supertest'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { app } from '../src/app'
import { signToken } from '../src/lib/jwt'
import { callsOn, resetFake, respond } from './helpers/fake-supabase.js'

vi.mock('../src/lib/supabase', () => import('./helpers/fake-supabase.js'))

beforeEach(resetFake)

const auth = { Authorization: `Bearer ${signToken(7)}` }

const row = {
  id: 5,
  tipo: 'compra',
  moeda_codigo: 'USD',
  moeda_base: 'BRL',
  valor: 500,
  taxa: 5.1,
  descricao: 'Compra',
  data_troca: '2026-12-09',
  criado_em: '2026-12-09T13:00:00Z',
}

const validBody = { type: 'buy', currency: 'usd', amount: 500, rate: 5.1, description: ' Compra ', date: '2026-12-09' }

describe('POST /diary', () => {
  it('grava a troca e devolve ela criada', async () => {
    respond({ data: row, error: null })

    const res = await request(app).post('/diary').set(auth).send(validBody)

    expect(res.status).toBe(201)
    expect(res.body).toEqual({
      id: 5,
      type: 'buy',
      currency: 'USD',
      baseCurrency: 'BRL',
      amount: 500,
      rate: 5.1,
      description: 'Compra',
      date: '2026-12-09',
      createdAt: '2026-12-09T13:00:00Z',
    })
    const insert = callsOn('trocas')[0].calls.find(([method]) => method === 'insert')
    expect(insert[1]).toEqual({
      usuario_id: 7,
      tipo: 'compra',
      moeda_codigo: 'USD',
      valor: 500,
      taxa: 5.1,
      descricao: 'Compra',
      data_troca: '2026-12-09',
      origem: 'diario',
    })
  })

  it('devolve todos os erros de uma vez', async () => {
    const res = await request(app)
      .post('/diary')
      .set(auth)
      .send({ type: 'x', currency: '1', amount: 0, rate: -1, description: '', date: '2026-02-30' })

    expect(res.status).toBe(400)
    expect(res.body.fields).toEqual({
      type: 'Escolha compra ou venda',
      currency: 'Moeda inválida',
      amount: 'Informe um valor maior que zero',
      rate: 'Informe um valor maior que zero',
      description: 'Informe a descrição',
      date: 'Data inválida',
    })
    expect(callsOn('trocas')).toHaveLength(0)
  })

  it('recusa o real como moeda da troca', async () => {
    const res = await request(app).post('/diary').set(auth).send({ ...validBody, currency: 'BRL' })

    expect(res.status).toBe(400)
    expect(res.body.fields.currency).toBe('Escolha uma moeda diferente do real')
  })

  it('devolve 400 quando o valor passa do limite da coluna no banco', async () => {
    respond({ data: null, error: { code: '22003', message: 'numeric field overflow' } })

    const res = await request(app).post('/diary').set(auth).send({ ...validBody, amount: 1e15 })

    expect(res.status).toBe(400)
    expect(res.body).toEqual({ message: 'Valor muito alto' })
  })

  it('recusa descrição com mais de 120 caracteres', async () => {
    const res = await request(app).post('/diary').set(auth).send({ ...validBody, description: 'a'.repeat(121) })

    expect(res.status).toBe(400)
    expect(res.body.fields.description).toBe('A descrição deve ter no máximo 120 caracteres')
  })
})

describe('GET /diary', () => {
  it('lista as trocas da conta, da mais recente para a mais antiga', async () => {
    // O Postgres pode devolver numeric como texto
    respond({ data: [{ ...row, tipo: 'venda', valor: '500.0000', taxa: '5.100000' }], error: null })

    const res = await request(app).get('/diary').set(auth)

    expect(res.status).toBe(200)
    expect(res.body[0]).toMatchObject({ type: 'sell', amount: 500, rate: 5.1 })
    const query = callsOn('trocas')[0]
    expect(query.calls).toContainEqual(['eq', 'usuario_id', 7])
    expect(query.calls).toContainEqual(['order', 'data_troca', { ascending: false }])
    expect(query.calls).toContainEqual(['order', 'id', { ascending: false }])
  })
})

describe('DELETE /diary/:id', () => {
  it('apaga a troca da própria conta', async () => {
    respond({ data: [{ id: 5 }], error: null })

    const res = await request(app).delete('/diary/5').set(auth)

    expect(res.status).toBe(204)
  })

  it('devolve 404 quando a troca não existe ou é de outra conta', async () => {
    respond({ data: [], error: null })

    const res = await request(app).delete('/diary/5').set(auth)

    expect(res.status).toBe(404)
    expect(res.body).toEqual({ message: 'Registro não encontrado' })
    const query = callsOn('trocas')[0]
    expect(query.calls).toContainEqual(['eq', 'id', 5])
    expect(query.calls).toContainEqual(['eq', 'usuario_id', 7])
  })

  it('recusa identificador inválido', async () => {
    const res = await request(app).delete('/diary/abc').set(auth)

    expect(res.status).toBe(400)
    expect(res.body).toEqual({ message: 'Identificador inválido' })
  })
})

describe('sem login', () => {
  it.each([
    ['get', '/diary'],
    ['post', '/diary'],
    ['delete', '/diary/5'],
  ])('%s %s devolve 401', async (method, path) => {
    const res = await request(app)[method](path)

    expect(res.status).toBe(401)
  })
})
