/**
 * fixture 모드 전용 실패 주입 규칙입니다 (NFR-003, spec 7.1절).
 *
 * 쿠키 `hn-scenario`에 `대상=동작` 규칙을 쉼표로 나열합니다.
 * - 대상: HNPWA 경로의 앞부분. 예) `news`, `ask`, `item`, `item/50405250`
 * - 동작: `500`, `timeout`, `invalid`, `empty`, `null`, `delay:<ms>`. `+`로 여러 개를 연결합니다.
 * 예) `ask=delay:2000+500,item=null`
 *
 * 쿠키를 사용하는 이유: 브라우저가 보내는 요청과 SSR 중 서버 내부에서 일어나는 요청에
 * 같은 규칙을 적용하기 위해서입니다. SSR 내부 요청은 Playwright가 가로챌 수 없습니다.
 */

export const SCENARIO_COOKIE = 'hn-scenario'

export type ScenarioOutcome = 'status500' | 'timeout' | 'invalid' | 'empty' | 'null'

export interface ScenarioRule {
  delayMs: number
  outcome: ScenarioOutcome | null
}

const OUTCOMES: Record<string, ScenarioOutcome> = {
  500: 'status500',
  timeout: 'timeout',
  invalid: 'invalid',
  empty: 'empty',
  null: 'null',
}

/** 경로에 가장 구체적으로 일치하는 규칙을 반환합니다. `item/1`이 `item`보다 우선합니다. */
export function resolveScenario(cookie: string | undefined, hnPath: string): ScenarioRule | null {
  if (!cookie) return null

  let matched: { target: string, rule: ScenarioRule } | null = null
  for (const entry of cookie.split(',')) {
    const [target, actions] = entry.split('=').map(s => s.trim())
    if (!target || !actions) continue
    if (hnPath !== target && !hnPath.startsWith(`${target}/`)) continue
    if (matched && matched.target.length >= target.length) continue

    const rule: ScenarioRule = { delayMs: 0, outcome: null }
    for (const action of actions.split('+')) {
      if (action.startsWith('delay:')) {
        const ms = Number(action.slice('delay:'.length))
        if (Number.isFinite(ms) && ms >= 0) rule.delayMs = ms
      }
      else if (action in OUTCOMES) {
        rule.outcome = OUTCOMES[action] ?? null
      }
    }
    matched = { target, rule }
  }
  return matched?.rule ?? null
}
