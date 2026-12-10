import bcrypt from 'bcryptjs'
import request from 'supertest'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { app } from '../src/app'
import { signToken, verifyToken } from '../src/lib/jwt'
import { callsOn, resetFake, respond } from './helpers/fake-supabase.js'

vi.mock('../src/lib/supabase', () => import('./helpers/fake-supabase.js'))

beforeEach(resetFake)

const maria = {
  id: 1,
  nome: 'Maria Silva',
  email: 'maria@email.com',
  criado_em: '2026-12-09T00:00:00Z',
  notificacoes_ativas: true,
}

const mariaJson = {
  id: 1,
  name: 'Maria Silva',
  email: 'maria@email.com',
  createdAt: '2026-12-09T00:00:00Z',
  notificationsEnabled: true,
}

// O Supabase simulado devolve a linha inteira; isto confere se a coluna foi mesmo pedida
function selectedColumns(query) {
  return query.calls.find(([method]) => method === 'select')[1]
}

describe('POST /users', () => {
  it('cria o usuário e devolve 201 sem a senha', async () => {
    respond({ data: [], error: null }, { data: maria, error: null })

    const res = await request(app)
      .post('/users')
      .send({ name: ' Maria Silva ', email: 'Maria@Email.com', password: 'segredo123' })

    expect(res.status).toBe(201)
    expect(res.body).toEqual(mariaJson)

    const insert = callsOn('usuarios')[1].calls.find(([method]) => method === 'insert')
    expect(insert[1]).toMatchObject({ nome: 'Maria Silva', email: 'maria@email.com' })
    expect(insert[1].senha.startsWith('$2')).toBe(true)
  })

  it('devolve 400 com os erros de cada campo', async () => {
    const res = await request(app).post('/users').send({ name: 'M', email: 'x', password: '123' })

    expect(res.status).toBe(400)
    expect(res.body).toEqual({
      message: 'Dados inválidos',
      fields: {
        name: 'Informe seu nome',
        email: 'Informe um e-mail válido',
        password: 'A senha deve ter pelo menos 6 caracteres',
      },
    })
  })

  it('devolve 409 quando o e-mail já está cadastrado', async () => {
    respond({ data: [{ id: 2 }], error: null })

    const res = await request(app)
      .post('/users')
      .send({ name: 'Maria Silva', email: 'maria@email.com', password: 'segredo123' })

    expect(res.status).toBe(409)
    expect(res.body).toEqual({
      message: 'Este e-mail já está cadastrado',
      fields: { email: 'Este e-mail já está cadastrado' },
    })
  })

  it('devolve 400 quando o JSON está quebrado', async () => {
    const res = await request(app)
      .post('/users')
      .set('Content-Type', 'application/json')
      .send('{"name": ')

    expect(res.status).toBe(400)
    expect(res.body).toEqual({ message: 'JSON inválido' })
  })
})

describe('POST /sessions', () => {
  it('devolve 401 quando a senha está errada', async () => {
    respond({ data: { ...maria, senha: bcrypt.hashSync('outra', 4) }, error: null })

    const res = await request(app)
      .post('/sessions')
      .send({ email: 'maria@email.com', password: 'segredo123' })

    expect(res.status).toBe(401)
    expect(res.body).toEqual({ message: 'E-mail ou senha incorretos' })
  })

  it('devolve o token e o usuário quando a senha está certa', async () => {
    respond({ data: { ...maria, senha: bcrypt.hashSync('segredo123', 4) }, error: null })

    const res = await request(app)
      .post('/sessions')
      .send({ email: 'maria@email.com', password: 'segredo123' })

    expect(res.status).toBe(200)
    expect(res.body.user).toEqual(mariaJson)
    expect(verifyToken(res.body.token)).toBe(1)
    expect(selectedColumns(callsOn('usuarios')[0])).toContain('notificacoes_ativas')
  })

  it('devolve 400 quando faltam e-mail e senha', async () => {
    const res = await request(app).post('/sessions').send({})

    expect(res.status).toBe(400)
    expect(res.body).toEqual({
      message: 'Dados inválidos',
      fields: { email: 'Informe seu e-mail', password: 'Informe sua senha' },
    })
  })
})

describe('GET /users/me', () => {
  it('devolve 401 sem o header de autorização', async () => {
    const res = await request(app).get('/users/me')

    expect(res.status).toBe(401)
    expect(res.body).toEqual({ message: 'Token de acesso não informado' })
  })

  it('devolve 401 com token inválido', async () => {
    const res = await request(app).get('/users/me').set('Authorization', 'Bearer abc')

    expect(res.status).toBe(401)
    expect(res.body).toEqual({ message: 'Sessão inválida ou expirada' })
  })

  it('devolve o usuário logado', async () => {
    respond({ data: maria, error: null })

    const res = await request(app)
      .get('/users/me')
      .set('Authorization', `Bearer ${signToken(1)}`)

    expect(res.status).toBe(200)
    expect(res.body).toEqual(mariaJson)
    expect(callsOn('usuarios')[0].calls).toContainEqual(['eq', 'id', 1])
    expect(selectedColumns(callsOn('usuarios')[0])).toContain('notificacoes_ativas')
  })
})

describe('rota inexistente', () => {
  it('devolve 404 com o método e o caminho', async () => {
    const res = await request(app).get('/nada')

    expect(res.status).toBe(404)
    expect(res.body).toEqual({ message: 'Rota GET /nada não encontrada' })
  })
})
