import { describe, expect, it, vi } from 'vitest'

import { createCache } from '../src/lib/cache'

function fakeClock() {
  let time = 0
  return { now: () => time, advance: (ms) => { time += ms } }
}

describe('createCache', () => {
  it('chama o loader uma vez enquanto o valor está no prazo', async () => {
    const cache = createCache({ now: fakeClock().now })
    const loader = vi.fn().mockResolvedValue('v1')

    expect(await cache.get('k', 1000, loader)).toBe('v1')
    expect(await cache.get('k', 1000, loader)).toBe('v1')
    expect(loader).toHaveBeenCalledTimes(1)
  })

  it('chama o loader de novo depois que o prazo acaba', async () => {
    const clock = fakeClock()
    const cache = createCache({ now: clock.now })
    const loader = vi.fn().mockResolvedValueOnce('v1').mockResolvedValueOnce('v2')

    await cache.get('k', 1000, loader)
    clock.advance(1001)

    expect(await cache.get('k', 1000, loader)).toBe('v2')
    expect(loader).toHaveBeenCalledTimes(2)
  })

  it('devolve o valor vencido quando o loader falha', async () => {
    const clock = fakeClock()
    const cache = createCache({ now: clock.now })
    await cache.get('k', 1000, async () => 'antigo')
    clock.advance(1001)

    const result = await cache.get('k', 1000, async () => { throw new Error('fora do ar') })

    expect(result).toBe('antigo')
  })

  it('repassa o erro quando o loader falha e não há valor guardado', async () => {
    const cache = createCache({ now: fakeClock().now })
    const error = new Error('fora do ar')

    await expect(cache.get('k', 1000, async () => { throw error })).rejects.toBe(error)
  })
})
