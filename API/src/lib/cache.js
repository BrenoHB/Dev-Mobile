// Cache em memória com prazo por chave.
// Se a busca falhar e houver um valor vencido, devolve o vencido: melhor uma cotação
// de algumas horas atrás do que uma tela de erro.
export function createCache({ now = Date.now } = {}) {
  const entries = new Map()

  async function get(key, ttlMs, loader) {
    const saved = entries.get(key)
    if (saved && now() - saved.savedAt <= ttlMs) return saved.value

    try {
      const value = await loader()
      entries.set(key, { value, savedAt: now() })
      return value
    } catch (error) {
      if (saved) return saved.value
      throw error
    }
  }

  return { get }
}
