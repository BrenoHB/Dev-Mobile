import Constants from 'expo-constants'

const API_PORT = 3333

// EXPO_PUBLIC_API_URL tem prioridade. Sem ela, usa o IP do computador que roda o Metro,
// o que funciona no celular físico (Expo Go), no emulador e na web.
function resolveApiUrl() {
  if (process.env.EXPO_PUBLIC_API_URL) return process.env.EXPO_PUBLIC_API_URL
  const host = Constants.expoConfig?.hostUri?.split(':')[0]
  return `http://${host ?? 'localhost'}:${API_PORT}`
}

export const API_URL = resolveApiUrl()

export class ApiError extends Error {
  readonly status: number
  readonly fields?: Record<string, string>

  constructor(message: string, status: number, fields?: Record<string, string>) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.fields = fields
  }
}

type RequestOptions = {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'
  body?: unknown
  token?: string | null
}

let onUnauthorized: (() => void) | null = null

export function setUnauthorizedHandler(handler: (() => void) | null) {
  onUnauthorized = handler
}

async function request<T>(path: string, { method = 'GET', body, token }: RequestOptions = {}) {
  const response = await fetch(`${API_URL}${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  })

  if (response.status === 204) return undefined as T

  const data = await response.json().catch(() => ({}))

  if (!response.ok) {
    if (response.status === 401 && token) onUnauthorized?.()
    throw new ApiError(data.message ?? 'Erro inesperado', response.status, data.fields)
  }

  return data as T
}

export function get<T>(path: string, token?: string | null) {
  return request<T>(path, { token })
}

export function post<T>(path: string, body: unknown, token?: string | null) {
  return request<T>(path, { method: 'POST', body, token })
}

export function put<T>(path: string, body?: unknown, token?: string | null) {
  return request<T>(path, { method: 'PUT', body, token })
}

export function patch<T>(path: string, body: unknown, token?: string | null) {
  return request<T>(path, { method: 'PATCH', body, token })
}

export function del(path: string, token?: string | null) {
  return request<void>(path, { method: 'DELETE', token })
}

// Traduz um erro de chamada à API em mensagem geral + erros por campo para os formulários
export function describeError(error: unknown) {
  if (error instanceof ApiError) {
    return { message: error.message, fields: error.fields }
  }
  return { message: 'Não foi possível conectar ao servidor', fields: undefined }
}
