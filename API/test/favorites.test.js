import request from 'supertest'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { app } from '../src/app'
import { signToken } from '../src/lib/jwt'
import { callsOn, resetFake, respond } from './helpers/fake-supabase.js'

vi.mock('../src/lib/supabase', () => import('./helpers/fake-supabase.js'))

beforeEach(resetFake)

const auth = { Authorization: `Bearer ${signToken(7)}` }
const list = (...codes) => ({ data: codes.map((code) => ({ moeda_codigo: code })), error: null })

describe('GET /favorites', () => {
  it('devolve os códigos da conta na ordem em que foram adicionados', async () => {
    respond(list('USD', 'EUR'))

    const res = await request(app).get('/favorites').set(auth)

    expect(res.status).toBe(200)
    expect(res.body).toEqual(['USD', 'EUR'])
    const query = callsOn('moedas_favoritas')[0]
    expect(query.calls).toContainEqual(['eq', 'usuario_id', 7])
    expect(query.calls).toContainEqual(['order', 'criado_em', { ascending: true }])
  })
})

describe('PUT /favorites/:code', () => {
  it('adiciona a moeda (em maiúsculas) e devolve a lista', async () => {
    respond({ data: null, error: null }, list('USD', 'BRL'))

    const res = await request(app).put('/favorites/brl').set(auth)

    expect(res.status).toBe(200)
    expect(res.body).toEqual(['USD', 'BRL'])
    const upsert = callsOn('moedas_favoritas')[0].calls.find(([method]) => method === 'upsert')
    expect(upsert[1]).toEqual({ usuario_id: 7, moeda_codigo: 'BRL' })
    expect(upsert[2]).toEqual({ onConflict: 'usuario_id,moeda_codigo', ignoreDuplicates: true })
  })

  it('recusa código inválido', async () => {
    const res = await request(app).put('/favorites/BR').set(auth)

    expect(res.status).toBe(400)
    expect(res.body.fields.code).toBe('Moeda inválida')
  })
})

describe('DELETE /favorites/:code', () => {
  it('remove a moeda da conta e devolve a lista', async () => {
    respond({ data: null, error: null }, list('EUR'))

    const res = await request(app).delete('/favorites/USD').set(auth)

    expect(res.status).toBe(200)
    expect(res.body).toEqual(['EUR'])
    const remove = callsOn('moedas_favoritas')[0]
    expect(remove.calls).toContainEqual(['delete'])
    expect(remove.calls).toContainEqual(['eq', 'usuario_id', 7])
    expect(remove.calls).toContainEqual(['eq', 'moeda_codigo', 'USD'])
  })
})

describe('sem login', () => {
  it.each([
    ['get', '/favorites'],
    ['put', '/favorites/USD'],
    ['delete', '/favorites/USD'],
  ])('%s %s devolve 401', async (method, path) => {
    const res = await request(app)[method](path)

    expect(res.status).toBe(401)
  })
})
