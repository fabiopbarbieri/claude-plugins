// Decisões puras do mod (sem $): ficam aqui para serem testadas sem o motor.

export type Pre = { prompt: string; n: number; handle?: string }

export type Msg = { handle?: string }

/** O resumo preparado só serve se a conversa ainda contém o que ele cobriu. */
export function preValido(pre: Pre | null, msgs: readonly Msg[]): pre is Pre {
  if (!pre) return false
  if (msgs.length < pre.n) return false
  if (pre.handle !== undefined) return msgs.some(m => m.handle === pre.handle)
  return true
}

export function gatilho(limite: number, margemPct: number): number {
  return Math.floor(limite * (1 - margemPct / 100))
}

/** Tokens a mais, depois de um fork que falhou, para o fim de turno tentar de novo. */
export const CRESCIMENTO_PCT = 5

export type Falha = { tokens: number } | null

export type PermissaoFim = 'sim' | 'desligado' | 'sem-limite' | 'abaixo' | 'falhou-antes'

export function fimPermitido(a: {
  ligado: boolean
  tokens?: number
  limite?: number
  margemPct: number
  falha: Falha
}): PermissaoFim {
  if (!a.ligado) return 'desligado'
  if (a.limite == null || a.tokens == null) return 'sem-limite'
  if (a.tokens < gatilho(a.limite, a.margemPct)) return 'abaixo'
  if (a.falha && a.tokens < a.falha.tokens + (a.limite * CRESCIMENTO_PCT) / 100) return 'falhou-antes'
  return 'sim'
}

export type AcaoAuto = 'passa' | 'puro' | 'repassa-pre' | 'novo-prompt'

/** O que o hook de session.compact faz com cada evento. */
export function escolherAuto(a: {
  trigger: string
  agentId?: string
  instructions?: string
  ligado: boolean
  pre: Pre | null
  msgs: readonly Msg[]
  modo: string
}): AcaoAuto {
  if (a.trigger !== 'auto' && a.trigger !== 'precompute') return 'passa'
  if (a.agentId || a.instructions) return 'passa'
  if (!a.ligado) return 'passa'
  if (a.trigger === 'auto' && preValido(a.pre, a.msgs)) return a.modo === 'puro' ? 'puro' : 'repassa-pre'
  return 'novo-prompt'
}
