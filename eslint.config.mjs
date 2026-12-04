// @ts-check
import withNuxt from './.nuxt/eslint.config.mjs'

export default withNuxt({
  // 기존 앱 측정용 스크립트와 수집한 API 응답은 앱 코드가 아니므로 검사하지 않습니다.
  ignores: ['tests/baseline/**', 'tests/fixtures/**'],
})
