import type { EngineInterface, Register, SessionCompacted, SessionCompactResult } from 'claude-code'
import type { Corrida } from '../types'
import { escolherAuto, fimPermitido, gatilho, type Falha, type Pre } from './logica'

const NOME = 'better-compact'
const ligadoRef = { plugin: 'better-compact', key: 'enabled' } as const
const ultimaRef = { plugin: 'better-compact', key: 'last' } as const
const historicoRef = { plugin: 'better-compact', key: 'history' } as const
const promptRef = { plugin: 'better-compact', key: 'lastPrompt' } as const

// O que o modelo recebe no fork (a conversa inteira, sem ferramentas).
const PEDIDO_AO_FORK = [
  'Esta conversa vai ser compactada. Escreva agora as instruções para o resumo que vai substituí-la.',
  'Escreva em português do Brasil, em primeira pessoa, como eu (o assistente) falando comigo mesmo depois da compactação, para retomar o trabalho sem perder nada que importe.',
  'Use apenas fatos que estão nesta conversa. Não invente nada. Se uma seção não tiver conteúdo, omita-a.',
  'Nunca escreva segredos (senhas, tokens, chaves, cookies): diga só onde ficam.',
  'Cubra, nesta ordem, só o que existir:',
  '1. Meu papel e o objetivo da sessão, e onde estou trabalhando (diretório, repositório, branch).',
  '2. As ordens da pessoa ainda em vigor, como ela as deu (preferências, escopo, o que autorizou e o que proibiu).',
  '3. Regras de segurança e limites, copiados literalmente.',
  '4. Decisões tomadas, com a razão em uma frase.',
  '5. A situação agora, com números, nomes de branches, commits e resultados de testes.',
  '6. Agentes e processos rodando: ids, o que fazem, como falar com eles e o que esperar deles.',
  '7. Ferramentas, variáveis, comandos e caminhos úteis que usei ou preciso.',
  '8. Erros que apareceram e o que aprendi com eles.',
  '9. A pergunta pendente à pessoa, se houver, com as opções e o que ela já respondeu. Inclua o que eu disse na minha última mensagem, se for relevante.',
  '10. Os próximos passos, em ordem.',
  'Seja direto e específico: nomes, números e caminhos exatos valem mais que descrições gerais.',
  'No máximo 1800 palavras. Responda só com o texto das instruções, sem prefácio, sem comentário e sem usar ferramentas.',
].join('\n')

type Escrito =
  | { ok: true; texto: string; ms: number; usage: Corrida['forkTokens'] }
  | { ok: false; motivo: string; ms: number }

type Voo = { promessa: Promise<Escrito>; ctl: AbortController; origem: 'fim' | 'compactacao'; motivoAborto: string }

function compactado(r: SessionCompactResult): r is SessionCompacted {
  return !r.skip
}

function limpar(t: string): string {
  return t
    .replace(/sk-[A-Za-z0-9_-]{16,}/g, '[segredo]')
    .replace(/gh[pousr]_[A-Za-z0-9]{20,}/g, '[segredo]')
    .replace(/Bearer\s+[A-Za-z0-9._-]{20,}/g, 'Bearer [segredo]')
    .replace(/AKIA[0-9A-Z]{16}/g, '[segredo]')
}

let margemPct = 1
let tetoMs = 180_000
let modoPrecompute = 'instructions'


let voo: Voo | null = null
let travado = false // fim de turno em andamento (fork + compactação)
let geracao = 0 // sobe a cada turno novo da conversa principal
let falhouFim: Falha = null // fork falhou no fim de turno: não repete até uma compactação ou crescimento
let pre: Pre | null = null // prompt do último precompute, enquanto a conversa ainda o contém

const ligado = async ($: EngineInterface): Promise<boolean> => {
  const { value } = await $.state.get(ligadoRef)
  return value !== false
}

const registrar = async ($: EngineInterface, c: Omit<Corrida, 'em'>) => {
  const em = new Date(await $.clock.now()).toISOString()
  const corrida: Corrida = { em, ...c }
  const { value } = await $.state.get(historicoRef)
  await $.state.set(historicoRef, [...(value ?? []), corrida].slice(-30))
  await $.state.set(ultimaRef, corrida)
  if (!c.falha && c.caminho !== 'precompute') {
    falhouFim = null
    pre = null
  }
}

const escrever = async ($: EngineInterface, ctl: AbortController, voo0: () => Voo | null): Promise<Escrito> => {
  const t0 = await $.clock.now()
  const timer = $.clock.after(tetoMs, () => {
    const v = voo0()
    if (v) v.motivoAborto = 'tempo'
    ctl.abort()
  })
  $.ui.status('Escrevendo o prompt da compactação…')
  $.ui.toast('Escrevendo o prompt da compactação…')
  try {
    const r = await $.model.fork({ prompt: PEDIDO_AO_FORK }, { signal: ctl.signal })
    const ms = (await $.clock.now()) - t0
    if (!r.isAnswered) {
      const v = voo0()
      const motivo = r.reason === 'aborted' ? 'fork cancelado (' + (v?.motivoAborto || 'abortado') + ')' : 'fork sem resposta: ' + r.reason
      return { ok: false, motivo, ms }
    }
    const texto = limpar(String(r.text ?? '')).trim()
    if (texto.length < 80) return { ok: false, motivo: 'fork veio vazio ou curto demais', ms }
    if (texto.length > 40000) return { ok: false, motivo: 'fork longo demais (' + texto.length + ' caracteres)', ms }
    const u = r.usage
    return {
      ok: true, texto, ms,
      usage: { entrada: u.input_tokens ?? 0, saida: u.output_tokens ?? 0, cacheLido: u.cache_read_input_tokens ?? 0, cacheCriado: u.cache_creation_input_tokens ?? 0 },
    }
  } catch (err) {
    return { ok: false, motivo: 'erro no fork: ' + String((err as Error)?.message ?? err).slice(0, 160), ms: (await $.clock.now()) - t0 }
  } finally {
    timer.cancel()
    $.ui.status(undefined)
  }
}

// Um fork por vez: quem chega durante o voo espera o mesmo resultado.
const obterPrompt = ($: EngineInterface, origem: Voo['origem']): Promise<Escrito> => {
  if (voo) return voo.promessa
  const ctl = new AbortController()
  const v: Voo = { ctl, origem, motivoAborto: '', promessa: undefined as unknown as Promise<Escrito> }
  voo = v
  v.promessa = escrever($, ctl, () => v).then(r => {
    if (voo === v) voo = null
    if (r.ok) {
      void $.state.set(promptRef, r.texto)
      $.ui.toast('Prompt da compactação pronto (' + r.texto.split(/\s+/).length + ' palavras).')
    } else {
      $.ui.toast('Prompt da compactação falhou: compactação segue normal.')
    }
    return r
  })
  return v.promessa
}

const lerLimite = async ($: EngineInterface) => {
  const u = await $.session.usage({ breakdown: 'summary' })
  const bd = u.context.breakdown
  const limite: number | undefined = bd?.autoCompactThreshold
  return {
    ativo: Boolean(bd?.isAutoCompactEnabled && limite),
    limite,
    gatilho: limite ? gatilho(limite, margemPct) : undefined,
    tokens: u.context.tokens as number | undefined,
  }
}

const fimDeTurno = async ($: EngineInterface, g: number) => {
  if (travado || voo) return
  travado = true
  const t0 = await $.clock.now()
  try {
    const on1 = await ligado($)
    if (!on1) return
    await $.clock.sleep(500) // deixa o turno terminar de verdade
    if (g !== geracao) return
    const l = await lerLimite($)
    if (!l.ativo || fimPermitido({ ligado: on1, tokens: l.tokens, limite: l.limite, margemPct, falha: falhouFim }) !== 'sim') return
    const p = await obterPrompt($, 'fim')
    if (!p.ok) {
      falhouFim = { tokens: l.tokens as number }
      await registrar($, { caminho: 'fim-de-turno', usouPrompt: false, falha: p.motivo, tokensAntes: l.tokens, forkMs: p.ms })
      return
    }
    for (let i = 0; i < 12; i++) {
      if (g !== geracao) {
        await registrar($, { caminho: 'fim-de-turno', usouPrompt: false, falha: 'a pessoa começou outro turno; desisti', tokensAntes: l.tokens, forkMs: p.ms, forkTokens: p.usage })
        return
      }
      try {
        const r = await $.session.compact({ instructions: p.texto })
        const totalMs = (await $.clock.now()) - t0
        if (!compactado(r)) {
          await registrar($, { caminho: 'fim-de-turno', usouPrompt: false, falha: 'compactação vetada: ' + String(r.skip), tokensAntes: l.tokens, forkMs: p.ms, forkTokens: p.usage })
        } else {
          await registrar($, {
            caminho: 'fim-de-turno', usouPrompt: true, tokensAntes: r.tokensBefore ?? l.tokens, tokensDepois: r.tokensAfter,
            forkMs: p.ms, forkTokens: p.usage, totalMs, resumoNovo: Boolean(r.usage), resumoSaida: r.usage?.output_tokens,
          })
          $.ui.toast('Conversa compactada com o prompt direcionado.')
        }
        return
      } catch {
        await $.clock.sleep(500) // ainda há turno rodando: tenta de novo
      }
    }
    await registrar($, { caminho: 'fim-de-turno', usouPrompt: false, falha: 'o motor não aceitou compactar (turno ainda rodando)', tokensAntes: l.tokens, forkMs: p.ms, forkTokens: p.usage })
  } catch (err) {
    try { await registrar($, { caminho: 'fim-de-turno', usouPrompt: false, falha: 'erro: ' + String((err as Error)?.message ?? err).slice(0, 160) }) } catch {}
  } finally {
    travado = false
  }
}


export const register: Register = (on, options) => {
  margemPct = Number(options?.margemPct ?? 1)
  tetoMs = Math.max(1, Number(options?.tetoForkSeg ?? 180)) * 1000
  modoPrecompute = String(options?.modoPrecompute ?? 'instructions')

  on('session.start', async ($, e, next) => {
    await $.command.register({
      name: NOME,
      description: 'Compactação com prompt direcionado: on, off ou status',
      argumentHint: '[on|off|status|prompt]',
    })
    return next(e)
  })

  on('turn.start', ($, e, next) => {
    if (!e.agentId) {
      geracao++
      if (voo && voo.origem === 'fim') {
        voo.motivoAborto = 'novo turno'
        voo.ctl.abort()
      }
    }
    return next(e)
  })

  on('turn.complete', ($, e, next) => {
    if (!e.agentId && !e.isAborted && e.reason === 'answer') void fimDeTurno($, geracao)
    return next(e)
  })

  on('session.load', ($, e, next) => {
    // /clear, /resume, rewind: o que foi preparado e o que falhou não valem mais
    pre = null
    falhouFim = null
    return next(e)
  })

  on('session.compact', async ($, e, next) => {
    const acao = escolherAuto({
      trigger: e.trigger, agentId: e.agentId, instructions: e.instructions,
      ligado: await ligado($), pre, msgs: e.messages, modo: modoPrecompute,
    })
    if (acao === 'passa') {
      // compactação manual ou de outro plugin da conversa principal: o preparado fica velho
      if (!e.agentId && (e.trigger === 'manual' || e.trigger === 'plugin')) {
        const r = await next(e)
        if (compactado(r)) pre = null
        return r
      }
      return next(e)
    }
    const caminho = e.trigger as 'auto' | 'precompute'
    const t0 = await $.clock.now()
    const antes = next.budget.remainingMs
    let instrucoes: string | undefined
    let falha: string | undefined
    let forkMs: number | undefined
    let forkTokens: Corrida['forkTokens']
    let nota: string | undefined
    if (acao === 'puro') {
      nota = 'auto sem instructions, reaproveitando o precompute'
    } else if (acao === 'repassa-pre' && pre) {
      instrucoes = pre.prompt
      nota = 'prompt do precompute repassado ao auto'
    } else {
      if (caminho === 'auto') pre = null // havia um preparado velho, ou nenhum
      const p = await obterPrompt($, 'compactacao')
      forkMs = p.ms
      if (p.ok) { instrucoes = p.texto; forkTokens = p.usage } else falha = p.motivo
    }
    const depois = next.budget.remainingMs
    if (caminho === 'precompute') {
      const ultima = e.messages[e.messages.length - 1]
      pre = instrucoes ? { prompt: instrucoes, n: e.messages.length, handle: ultima?.handle } : null
    }
    let r
    try {
      r = await next(instrucoes ? { ...e, instructions: instrucoes } : e)
    } catch (err) {
      await registrar($, { caminho, usouPrompt: false, falha: 'next falhou: ' + String((err as Error)?.message ?? err).slice(0, 160), forkMs })
      return next(e)
    }
    const totalMs = (await $.clock.now()) - t0
    await registrar($, {
      caminho, usouPrompt: Boolean(instrucoes) && compactado(r), falha: falha ?? (compactado(r) ? undefined : 'vetada: ' + r.skip),
      tokensAntes: compactado(r) ? r.tokensBefore : undefined, tokensDepois: compactado(r) ? r.tokensAfter : undefined, forkMs, forkTokens, totalMs,
      resumoNovo: compactado(r) ? Boolean(r.usage) : undefined, resumoSaida: compactado(r) ? r.usage?.output_tokens : undefined, orcamento: [antes, depois], nota,
    })
    return r
  })

  on('command.run', { command: NOME }, async ($, e) => {
    const arg = e.args.trim().toLowerCase()
    if (arg === 'on' || arg === 'off') {
      await $.state.set(ligadoRef, arg === 'on')
      return { text: (arg === 'on' ? 'ligado' : 'desligado') + ' nesta sessão.' }
    }
    if (arg === 'prompt') {
      const { value } = await $.state.get(promptRef)
      return { text: value ? 'Último prompt usado:\n\n' + value : 'Ainda não houve prompt.' }
    }
    if (arg !== '' && arg !== 'status') return { text: 'Uso: /better-compact on|off|status|prompt' }
    const on1 = await ligado($)
    const l = await lerLimite($)
    const { value: ult } = await $.state.get(ultimaRef)
    const linhas = [
      (on1 ? 'ligado' : 'desligado') + ' (margem ' + margemPct + '%, teto do fork ' + tetoMs / 1000 + ' s)',
      l.ativo
        ? 'Limite de autocompact: ' + l.limite + ' tokens; gatilho do fim de turno: ' + l.gatilho + '; em uso: ' + (l.tokens ?? 'desconhecido')
        : 'Autocompact desligado ou sem limite: o mod não faz nada.',
    ]
    if (!ult) linhas.push('Nenhuma compactação registrada.')
    else {
      linhas.push(
        'Última: ' + ult.em + ', caminho ' + ult.caminho + ', ' + (ult.usouPrompt ? 'com o prompt direcionado' : 'sem o prompt'),
        '  tokens ' + (ult.tokensAntes ?? '?') + ' -> ' + (ult.tokensDepois ?? '?') + ', fork ' + (ult.forkMs ?? '-') + ' ms' + (ult.forkTokens ? ' (' + ult.forkTokens.saida + ' tokens de saída)' : '') + ', total ' + (ult.totalMs ?? '-') + ' ms' +
          (ult.resumoNovo === undefined ? '' : ult.resumoNovo ? ', resumo pago' : ', resumo reaproveitado'),
      )
      if (ult.falha) linhas.push('  falha/desistência: ' + ult.falha)
      if (ult.nota) linhas.push('  nota: ' + ult.nota)
    }
    return { text: linhas.join('\n') }
  })
}
