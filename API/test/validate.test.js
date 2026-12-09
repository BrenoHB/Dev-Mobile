import { describe, expect, it } from 'vitest'

import { AppError } from '../src/errors/app-error'
import {
  assertValid,
  bool,
  currencyCode,
  email,
  idParam,
  isoDate,
  oneOf,
  positiveNumber,
  text,
} from '../src/lib/validate'

describe('text', () => {
  it('tira os espaços das pontas e não marca erro quando o tamanho é válido', () => {
    const fields = {}
    expect(text(fields, 'name', '  Ana  ', { min: 2, max: 10, message: 'curto' })).toBe('Ana')
    expect(fields).toEqual({})
  })

  it('usa a mensagem principal quando falta texto e a de máximo quando passa do limite', () => {
    const fields = {}
    text(fields, 'a', ' ', { message: 'Informe a descrição' })
    text(fields, 'b', 'abcdef', { max: 3, message: 'curto', maxMessage: 'longo' })
    text(fields, 'c', 123, { message: 'Informe o nome' })
    expect(fields).toEqual({ a: 'Informe a descrição', b: 'longo', c: 'Informe o nome' })
  })
})

describe('email', () => {
  it('devolve o e-mail em minúsculas e sem espaços', () => {
    const fields = {}
    expect(email(fields, 'email', ' Maria@Email.COM ')).toBe('maria@email.com')
    expect(fields).toEqual({})
  })

  it('marca erro para e-mail sem formato ou com mais de 255 caracteres', () => {
    const fields = {}
    email(fields, 'a', 'maria')
    email(fields, 'b', `${'x'.repeat(250)}@email.com`)
    expect(fields).toEqual({ a: 'Informe um e-mail válido', b: 'Informe um e-mail válido' })
  })
})

describe('currencyCode', () => {
  it('devolve o código em maiúsculas', () => {
    const fields = {}
    expect(currencyCode(fields, 'currency', 'usd')).toBe('USD')
    expect(fields).toEqual({})
  })

  it('marca erro para códigos que não têm 3 letras', () => {
    const fields = {}
    currencyCode(fields, 'a', 'US')
    currencyCode(fields, 'b', 'US1')
    currencyCode(fields, 'c', undefined)
    expect(fields).toEqual({ a: 'Moeda inválida', b: 'Moeda inválida', c: 'Moeda inválida' })
  })
})

describe('positiveNumber', () => {
  it('aceita número finito maior que zero', () => {
    const fields = {}
    expect(positiveNumber(fields, 'amount', 5.1)).toBe(5.1)
    expect(fields).toEqual({})
  })

  it('recusa zero, negativo, texto e infinito', () => {
    const fields = {}
    positiveNumber(fields, 'a', 0)
    positiveNumber(fields, 'b', -1)
    positiveNumber(fields, 'c', '5')
    positiveNumber(fields, 'd', Infinity, 'Informe o orçamento')
    expect(fields).toEqual({
      a: 'Informe um valor maior que zero',
      b: 'Informe um valor maior que zero',
      c: 'Informe um valor maior que zero',
      d: 'Informe o orçamento',
    })
  })
})

describe('oneOf', () => {
  it('aceita só valores da lista', () => {
    const fields = {}
    expect(oneOf(fields, 'type', 'buy', ['buy', 'sell'], 'Escolha compra ou venda')).toBe('buy')
    oneOf(fields, 'other', 'x', ['buy', 'sell'], 'Escolha compra ou venda')
    expect(fields).toEqual({ other: 'Escolha compra ou venda' })
  })
})

describe('isoDate', () => {
  it('aceita uma data real no formato AAAA-MM-DD', () => {
    const fields = {}
    expect(isoDate(fields, 'date', '2026-12-09')).toBe('2026-12-09')
    expect(fields).toEqual({})
  })

  it('recusa data inexistente ou em outro formato', () => {
    const fields = {}
    isoDate(fields, 'a', '2026-02-30')
    isoDate(fields, 'b', '09/12/2026')
    isoDate(fields, 'c', 20261209)
    expect(fields).toEqual({ a: 'Data inválida', b: 'Data inválida', c: 'Data inválida' })
  })
})

describe('bool', () => {
  it('aceita só true ou false', () => {
    const fields = {}
    expect(bool(fields, 'a', false)).toBe(false)
    bool(fields, 'b', 'sim')
    expect(fields).toEqual({ b: 'Valor inválido' })
  })
})

describe('assertValid', () => {
  it('não faz nada quando não há erros', () => {
    expect(() => assertValid({})).not.toThrow()
  })

  it('lança AppError 400 com os campos', () => {
    try {
      assertValid({ name: 'Informe seu nome' })
      expect.unreachable()
    } catch (error) {
      expect(error).toBeInstanceOf(AppError)
      expect(error.statusCode).toBe(400)
      expect(error.message).toBe('Dados inválidos')
      expect(error.fields).toEqual({ name: 'Informe seu nome' })
    }
  })
})

describe('idParam', () => {
  it('converte o parâmetro da rota em inteiro positivo', () => {
    expect(idParam('5')).toBe(5)
  })

  it.each(['abc', '0', '-1', '1.5', ''])('recusa %j com 400', value => {
    expect(() => idParam(value)).toThrowError(
      expect.objectContaining({ statusCode: 400, message: 'Identificador inválido' }),
    )
  })
})
