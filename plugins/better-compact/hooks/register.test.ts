import { expect, mock, test } from 'claude-code/testing'

const usoFalso: any = {
  startedAt: 0,
  rateLimits: [],
  context: {
    tokens: 90_000,
    window: 200_000,
    percent: 45,
    breakdown: { isAutoCompactEnabled: true, autoCompactThreshold: 100_000 },
  },
}

test('on, off e status valem para a sessão', async ($, on) => {
  on('command.register', () => ({ value: { command: 'better-compact' } }))
  on('session.usage', () => ({ value: usoFalso as never }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })

  const status = await $.command.run({ command: 'better-compact', args: 'status' } as never)
  expect(status.text).toContain('ligado')
  expect(status.text).toContain('margem 4%')
  expect(status.text).toContain('96000')

  const off = await $.command.run({ command: 'better-compact', args: 'off' } as never)
  expect(off.text).toContain('desligado')
  const again = await $.command.run({ command: 'better-compact', args: 'status' } as never)
  expect(again.text).toContain('desligado')
})

test('sem limite de autocompact o status avisa que nada é feito', async ($, on) => {
  on('session.usage', () => ({ value: { ...usoFalso, context: { ...usoFalso.context, breakdown: { isAutoCompactEnabled: false } } } as never }))
  const status = await $.command.run({ command: 'better-compact', args: '' } as never)
  expect(status.text).toContain('não faz nada')
})

const TEXTO = 'Instruções de resumo com conteúdo suficiente para passar do mínimo de oitenta caracteres, escritas pelo modelo.'
const turno = { answer: 'ok', durationMs: 1, isAborted: false, turnId: 't1', reason: 'answer' } as never

function montar(on: any, o: {
  tokens: number; fork?: () => unknown; chamadas: { fork: number; compact: string[] } }) {
  on('command.register', () => ({ value: { command: 'better-compact' } }))
  on('turn.complete', (_: unknown, e: any) => ({ text: e.answer }))
  on('ui.status', () => ({ value: undefined as never }))
  on('ui.toast', () => ({ value: undefined as never }))
  on('session.usage', () => ({ value: { ...usoFalso, context: { ...usoFalso.context, tokens: o.tokens } } as never }))
  on('model.fork', async () => {
    o.chamadas.fork++
    return { value: ((await o.fork?.()) ?? { isAnswered: true, text: TEXTO, usage: { input_tokens: 1, output_tokens: 2 }, effort: 'low' }) as never }
  })
  on('session.compact', (_: unknown, e: any) => {
    o.chamadas.compact.push(String(e.instructions))
    return { messages: [{ role: 'user', text: 'resumo', toolUses: [] }], tokensBefore: o.tokens, tokensAfter: 5000 } as never
  })
  on('turn.start', (_: unknown, e: any) => ({ turnId: e.turnId }))
}

test('fim de turno acima do gatilho compacta com o prompt escrito pelo modelo', async ($, on) => {
  const clock = mock.clock(on)
  const c = { fork: 0, compact: [] as string[] }
  montar(on, { tokens: 99500, chamadas: c })
  await $.turn.complete(turno)
  await clock.advance(2500)
  expect(c.fork).toBe(1)
  expect(c.compact).toEqual([TEXTO])
  const s = await $.command.run({ command: 'better-compact', args: 'status' } as never)
  expect(s.text).toContain('fim-de-turno')
  expect(s.text).toContain('com o prompt direcionado')
})

test('abaixo do gatilho nada acontece', async ($, on) => {
  const clock = mock.clock(on)
  const c = { fork: 0, compact: [] as string[] }
  montar(on, { tokens: 90000, chamadas: c })
  await $.turn.complete(turno)
  await clock.advance(2000)
  expect(c.fork).toBe(0)
  expect(c.compact).toEqual([])
})

test('desligado: nem fork nem compactação', async ($, on) => {
  const clock = mock.clock(on)
  const c = { fork: 0, compact: [] as string[] }
  montar(on, { tokens: 99500, chamadas: c })
  await $.command.run({ command: 'better-compact', args: 'off' } as never)
  await $.turn.complete(turno)
  await clock.advance(2000)
  expect(c.fork).toBe(0)
})

test('fork sem resposta: não compacta e não repete no turno seguinte', async ($, on) => {
  const clock = mock.clock(on)
  const c = { fork: 0, compact: [] as string[] }
  montar(on, { tokens: 99500, chamadas: c, fork: () => ({ isAnswered: false, reason: 'api-error', usage: {} }) })
  await $.turn.complete(turno)
  await clock.advance(2000)
  await $.turn.complete(turno)
  await clock.advance(2000)
  expect(c.fork).toBe(1)
  expect(c.compact).toEqual([])
  const s = await $.command.run({ command: 'better-compact', args: 'status' } as never)
  expect(s.text).toContain('fork sem resposta')
})

test('turno novo durante o fork: desiste sem compactar', async ($, on) => {
  const clock = mock.clock(on)
  const c = { fork: 0, compact: [] as string[] }
  montar(on, { tokens: 99500, chamadas: c, fork: async () => { await clock.sleep(800); return undefined } })
  await $.turn.complete(turno)
  await clock.advance(1000)
  await $.turn.start({ text: 'outra', turnId: 't2' } as never)
  await clock.advance(2500)
  expect(c.compact).toEqual([])
})
