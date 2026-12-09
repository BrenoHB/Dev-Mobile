// Supabase simulado para os testes.
// Cada consulta aguardada recebe a próxima resposta da fila ({ data, error }) e fica registrada
// em `queries`, para os testes conferirem tabela, filtros e valores enviados.
const queries = []
const responses = []

export function respond(...results) {
  responses.push(...results)
}

export function resetFake() {
  queries.length = 0
  responses.length = 0
}

export function callsOn(table) {
  return queries.filter(query => query.table === table)
}

function from(table) {
  const query = { table, calls: [] }
  queries.push(query)

  const builder = new Proxy(
    {},
    {
      get(_, method) {
        if (method === 'then') {
          const result = responses.shift() ?? { data: null, error: null }
          return (resolve, reject) => Promise.resolve(result).then(resolve, reject)
        }
        return (...args) => {
          query.calls.push([method, ...args])
          return builder
        }
      },
    },
  )

  return builder
}

export const supabase = { from }
