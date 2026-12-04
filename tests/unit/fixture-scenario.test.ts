import { describe, expect, it } from 'vitest'
import { resolveScenario } from '../../server/utils/fixture-scenario'

describe('resolveScenario (NFR-003 실패 주입 규칙)', () => {
  it('쿠키가 없으면 규칙이 없다', () => {
    expect(resolveScenario(undefined, 'news/1')).toBeNull()
  })

  it('경로 앞부분이 일치하는 규칙을 적용하고, 지연과 결과를 함께 해석한다', () => {
    expect(resolveScenario('ask=delay:2000+500', 'ask/1'))
      .toEqual({ delayMs: 2000, outcome: 'status500', synthetic: null })
  })

  it('다른 대상의 규칙은 적용하지 않는다', () => {
    expect(resolveScenario('ask=500', 'news/1')).toBeNull()
    expect(resolveScenario('item=500', 'items/1')).toBeNull()
  })

  it('더 구체적인 대상이 우선한다', () => {
    expect(resolveScenario('item=null,item/7=500', 'item/7')?.outcome).toBe('status500')
    expect(resolveScenario('item/7=500,item=null', 'item/7')?.outcome).toBe('status500')
    expect(resolveScenario('item=null,item/7=500', 'item/8')?.outcome).toBe('null')
  })

  it('프로토타입 속성 이름(constructor 등)은 동작으로 인정하지 않는다 (M-6)', () => {
    expect(resolveScenario('ask=constructor', 'ask/1')).toEqual({ delayMs: 0, outcome: null, synthetic: null })
    expect(resolveScenario('ask=toString', 'ask/1')?.outcome).toBeNull()
  })

  it('합성 fixture 이름은 경로 조작 문자를 허용하지 않는다', () => {
    expect(resolveScenario('item=synthetic:item-malicious', 'item/1')?.synthetic).toBe('item-malicious')
    expect(resolveScenario('item=synthetic:../../secret', 'item/1')?.synthetic).toBeNull()
  })
})
