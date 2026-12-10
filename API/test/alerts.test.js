import request from 'supertest'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { app } from '../src/app'
import { signToken } from '../src/lib/jwt'
import { callsOn, resetFake, respond } from './helpers/fake-supabase.js'

vi.mock('../src/lib/supabase', () => import('./helpers/fake-supabase.js'))

beforeEach(resetFake)

const auth = { Authorization: `Bearer ${signToken(7)}` }

const row = {
  id: 3,
  moeda_origem: 'BRL',
  moeda_destino: 'USD',
  valor_alvo: 5.4,
  direcao: 'abaixo',
  ativo: true,
  criado_em: '2026-12-09T13:00:00Z',
}

const validBody = { from: 'BRL', to: 'USD', target: 5.4, direction: 'below' }

describe('GET /alerts', () => {
  it('lista os alertas da conta, do mais novo para o mais antigo', async () => {
    respond({ data: [{ ...row, direcao: 'acima', valor_alvo: '5.400000' }], error: null })

    const res = await request(app).get('/alerts').set(auth)

    expect(res.status).toBe(200)
    expect(res.body).toEqual([
      { id: 3, from: 'BRL', to: 'USD', target: 5.4, direction: 'above', enabled: true, createdAt: '2026-12-09T13:00:00Z' },
    ])
    const query = callsOn('alertas')[0]
    expect(query.calls).toContainEqual(['eq', 'usuario_id', 7])
    expect(query.calls).toContainEqual(['order', 'criado_em', { ascending: false }])
  })
})

describe('POST /alerts', () => {
  it('grava o alerta e devolve ele criado', async () => {
    respond({ data: row, error: null })

    const res = await request(app).post('/alerts').set(auth).send(validBody)

    expect(res.status).toBe(201)
    expect(res.body).toMatchObject({ id: 3, direction: 'below', enabled: true })
    const insert = callsOn('alertas')[0].calls.find(([method]) => method === 'insert')
    expect(insert[1]).toEqual({
      usuario_id: 7,
      moeda_origem: 'BRL',
      moeda_destino: 'USD',
      valor_alvo: 5.4,
      direcao: 'abaixo',
    })
  })

  it('recusa moedas iguais', async () => {
    const res = await request(app).post('/alerts').set(auth).send({ ...validBody, to: 'brl' })

    expect(res.status).toBe(400)
    expect(res.body.fields.to).toBe('Escolha moedas diferentes')
  })

  it('recusa direção desconhecida', async () => {
    const res = await request(app).post('/alerts').set(auth).send({ ...validBody, direction: 'up' })

    expect(res.status).toBe(400)
    expect(res.body.fields.direction).toBe('Direção inválida')
  })

  it('recusa moeda e meta inválidas', async () => {
    const res = await request(app).post('/alerts').set(auth).send({ ...validBody, from: 'R$', target: 0 })

    expect(res.status).toBe(400)
    expect(res.body.fields).toEqual({ from: 'Moeda inválida', target: 'Informe um valor maior que zero' })
  })
})

describe('PATCH /alerts/:id', () => {
  it('desliga o alerta da própria conta', async () => {
    respond({ data: [{ ...row, ativo: false }], error: null })

    const res = await request(app).patch('/alerts/3').set(auth).send({ enabled: false })

    expect(res.status).toBe(200)
    expect(res.body.enabled).toBe(false)
    const update = callsOn('alertas')[0]
    expect(update.calls.find(([method]) => method === 'update')[1]).toEqual({ ativo: false })
    expect(update.calls).toContainEqual(['eq', 'id', 3])
    expect(update.calls).toContainEqual(['eq', 'usuario_id', 7])
  })

  it('devolve 404 quando o alerta não existe ou é de outra conta', async () => {
    respond({ data: [], error: null })

    const res = await request(app).patch('/alerts/3').set(auth).send({ enabled: true })

    expect(res.status).toBe(404)
    expect(res.body).toEqual({ message: 'Alerta não encontrado' })
  })

  it('recusa enabled que não é verdadeiro ou falso', async () => {
    const res = await request(app).patch('/alerts/3').set(auth).send({ enabled: 'no' })

    expect(res.status).toBe(400)
    expect(res.body.fields.enabled).toBe('Valor inválido')
  })
})

describe('DELETE /alerts/:id', () => {
  it('apaga o alerta da própria conta', async () => {
    respond({ data: [{ id: 3 }], error: null })

    const res = await request(app).delete('/alerts/3').set(auth)

    expect(res.status).toBe(204)
  })

  it('devolve 404 para alerta de outra conta', async () => {
    respond({ data: [], error: null })

    const res = await request(app).delete('/alerts/3').set(auth)

    expect(res.status).toBe(404)
    expect(callsOn('alertas')[0].calls).toContainEqual(['eq', 'usuario_id', 7])
  })
})

describe('sem login', () => {
  it.each([
    ['get', '/alerts'],
    ['post', '/alerts'],
    ['patch', '/alerts/3'],
    ['delete', '/alerts/3'],
  ])('%s %s devolve 401', async (method, path) => {
    const res = await request(app)[method](path)

    expect(res.status).toBe(401)
  })
})
