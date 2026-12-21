import { expect, test } from 'claude-code/testing'
import { escolherAuto, fimPermitido, gatilho, preValido } from './logica'

const pre = { prompt: 'p', n: 3, handle: 'h3' }
const msgs = [{ handle: 'h1' }, { handle: 'h2' }, { handle: 'h3' }, { handle: 'h4' }]
const base = { trigger: 'auto', ligado: true, pre: null, msgs, modo: 'instructions' }

test('gatilho é o limite menos a margem', () => {
  expect(gatilho(67000, 1)).toBe(66330)
  expect(gatilho(100000, 15)).toBe(85000)
})

test('auto sem preparado pede prompt novo; precompute também', () => {
  expect(escolherAuto(base)).toBe('novo-prompt')
  expect(escolherAuto({ ...base, trigger: 'precompute' })).toBe('novo-prompt')
})

test('auto com preparado válido o repassa; no modo puro deixa sem instructions', () => {
  expect(escolherAuto({ ...base, pre })).toBe('repassa-pre')
  expect(escolherAuto({ ...base, pre, modo: 'puro' })).toBe('puro')
})

test('preparado velho (conversa mudou ou encolheu) não vale: prompt novo', () => {
  expect(preValido({ ...pre, handle: 'sumiu' }, msgs)).toBe(false)
  expect(preValido(pre, msgs.slice(0, 2))).toBe(false)
  expect(escolherAuto({ ...base, pre: { ...pre, handle: 'sumiu' } })).toBe('novo-prompt')
})

test('manual, plugin, subagente, com instructions e desligado ficam intocados', () => {
  expect(escolherAuto({ ...base, trigger: 'manual' })).toBe('passa')
  expect(escolherAuto({ ...base, trigger: 'plugin' })).toBe('passa')
  expect(escolherAuto({ ...base, agentId: 'a1' })).toBe('passa')
  expect(escolherAuto({ ...base, instructions: 'x' })).toBe('passa')
  expect(escolherAuto({ ...base, ligado: false })).toBe('passa')
})

test('fim de turno: acima, abaixo, desligado, sem limite', () => {
  const a = { ligado: true, limite: 100000, margemPct: 1, falha: null }
  expect(fimPermitido({ ...a, tokens: 99000 })).toBe('sim')
  expect(fimPermitido({ ...a, tokens: 98999 })).toBe('abaixo')
  expect(fimPermitido({ ...a, tokens: 99000, ligado: false })).toBe('desligado')
  expect(fimPermitido({ ...a, tokens: 99000, limite: undefined })).toBe('sem-limite')
})

test('depois de uma falha só tenta de novo quando os tokens crescem', () => {
  const a = { ligado: true, limite: 100000, margemPct: 1, falha: { tokens: 99000 } }
  expect(fimPermitido({ ...a, tokens: 99500 })).toBe('falhou-antes')
  expect(fimPermitido({ ...a, tokens: 104000 })).toBe('sim')
})
