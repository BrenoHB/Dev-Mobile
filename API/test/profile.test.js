import request from 'supertest'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { app } from '../src/app'
import { signToken } from '../src/lib/jwt'
import { callsOn, resetFake, respond } from './helpers/fake-supabase.js'

vi.mock('../src/lib/supabase', () => import('./helpers/fake-supabase.js'))

beforeEach(resetFake)

const ana = {
  id: 7,
  nome: 'Ana Paula',
  email: 'ana@email.com',
  criado_em: '2026-12-09T00:00:00Z',
  notificacoes_ativas: true,
}

function patchMe(body) {
  return request(app).patch('/users/me').set('Authorization', `Bearer ${signToken(7)}`).send(body)
}

function callArgs(query, method) {
  return query.calls.find(([name]) => name === method)
}

describe('PATCH /users/me', () => {
  it('altera o nome', async () => {
    respond({ data: ana, error: null })

    const res = await patchMe({ name: 'Ana Paula' })

    expect(res.status).toBe(200)
    expect(res.body.name).toBe('Ana Paula')
    const update = callsOn('usuarios')[0]
    expect(callArgs(update, 'update')[1]).toEqual({ nome: 'Ana Paula' })
    expect(update.calls).toContainEqual(['eq', 'id', 7])
  })

  it('desliga as notificações', async () => {
    respond({ data: { ...ana, notificacoes_ativas: false }, error: null })

    const res = await patchMe({ notificationsEnabled: false })

    expect(res.status).toBe(200)
    expect(res.body.notificationsEnabled).toBe(false)
    expect(callArgs(callsOn('usuarios')[0], 'update')[1]).toEqual({ notificacoes_ativas: false })
  })

  it('devolve 409 quando o e-mail é de outra conta', async () => {
    respond({ data: [{ id: 9 }], error: null })

    const res = await patchMe({ email: 'Outra@Email.com' })

    expect(res.status).toBe(409)
    expect(res.body.fields.email).toBe('Este e-mail já está cadastrado')
    const search = callsOn('usuarios')[0]
    expect(search.calls).toContainEqual(['eq', 'email', 'outra@email.com'])
    expect(search.calls).toContainEqual(['neq', 'id', 7])
  })

  it('devolve 400 quando nenhum campo foi enviado', async () => {
    const res = await patchMe({})

    expect(res.status).toBe(400)
    expect(res.body).toEqual({ message: 'Informe ao menos um campo' })
  })

  it('usa as mesmas regras do cadastro', async () => {
    const res = await patchMe({ name: 'A', notificationsEnabled: 'sim' })

    expect(res.status).toBe(400)
    expect(res.body.fields).toEqual({ name: 'Informe seu nome', notificationsEnabled: 'Valor inválido' })
  })

  it('exige login', async () => {
    const res = await request(app).patch('/users/me').send({ name: 'Ana Paula' })

    expect(res.status).toBe(401)
  })
})

describe('POST /users e as favoritas padrão', () => {
  const body = { name: 'Ana Paula', email: 'ana@email.com', password: 'segredo123' }

  it('grava USD, EUR, GBP e JPY para a conta nova, nessa ordem', async () => {
    respond({ data: [], error: null }, { data: ana, error: null })

    const res = await request(app).post('/users').send(body)

    expect(res.status).toBe(201)
    const rows = callArgs(callsOn('moedas_favoritas')[0], 'insert')[1]
    expect(rows.map((row) => row.moeda_codigo)).toEqual(['USD', 'EUR', 'GBP', 'JPY'])
    expect(rows.every((row) => row.usuario_id === 7)).toBe(true)
    const times = rows.map((row) => row.criado_em)
    expect(new Set(times).size).toBe(4)
    expect([...times].sort()).toEqual(times)
  })

  it('continua criando a conta quando as favoritas falham', async () => {
    vi.spyOn(console, 'error').mockImplementationOnce(() => {})
    respond({ data: [], error: null }, { data: ana, error: null }, { data: null, error: { message: 'x' } })

    const res = await request(app).post('/users').send(body)

    expect(res.status).toBe(201)
  })
})
