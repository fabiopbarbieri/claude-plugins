export type Corrida = {
  /** ISO do momento em que terminou */
  em: string
  /** fim-de-turno, auto, precompute */
  caminho: 'fim-de-turno' | 'auto' | 'precompute'
  /** o prompt direcionado foi usado */
  usouPrompt: boolean
  /** motivo da falha ou da desistência, se houver */
  falha?: string
  tokensAntes?: number
  tokensDepois?: number
  /** ms do fork */
  forkMs?: number
  forkTokens?: { entrada: number; saida: number; cacheLido: number; cacheCriado: number }
  /** ms da compactação inteira (do pedido ao resultado) */
  totalMs?: number
  /** true se o motor pagou um resumo novo (usage presente) */
  resumoNovo?: boolean
  /** tokens de saída do resumo do motor, se pago */
  resumoSaida?: number
  /** orçamento restante do hook (ms) antes e depois do fork */
  orcamento?: [number, number]
  /** nota livre */
  nota?: string
}

declare module 'claude-code' {
  interface PluginState {
    'better-compact': {
      enabled: boolean
      last: Corrida | null
      history: Corrida[]
      lastPrompt: string
    }
  }
}
