# 기존 앱 기준선 (legacy-vue2)

마이그레이션 전 Vue 2 앱(`legacy-vue2` 태그, 커밋 `023123c`)의 동작을 기록한 시나리오와 결과입니다.
시나리오 ID(B-01~B-11)와 판정은 `docs/spec.md` 7.3절과 연결됩니다.

## 파일

- `legacy-baseline.cjs`: 기존 앱을 Playwright(Chromium)로 조작하는 스크립트입니다. `api.hnpwa.com` 요청을 가로채 `tests/fixtures/hn`의 응답을 돌려주고, 시나리오별로 지연과 실패를 주입합니다.
- `legacy-baseline.result.json`: 2026-12-04에 실행한 결과입니다.

## 다시 실행하는 방법

기존 앱은 `pnpm dev`를 실행하면 Git이 추적하는 `index.html`을 덮어씁니다. 그래서 작업 폴더가 아닌 별도 폴더에서 실행합니다.

```bash
mkdir -p /tmp/legacy && git archive legacy-vue2 | tar -x -C /tmp/legacy
```

```bash
cd /tmp/legacy && pnpm install --frozen-lockfile && cp index.dev.html index.html && npx vite --port 5173
```

다른 터미널의 저장소 루트에서 다음 명령을 실행합니다.

```bash
BASELINE_OUT=tests/baseline/legacy-baseline.result.json node tests/baseline/legacy-baseline.cjs
```

## 신규 앱과의 관계

기존 앱은 브라우저에서 HNPWA를 직접 호출하고, 신규 앱은 서버(BFF)를 거쳐 호출합니다. 요청을 가로채는 위치가 달라서 이 스크립트를 신규 앱에 그대로 실행할 수는 없습니다. 신규 앱에서는 같은 조건을 Playwright E2E 테스트(`tests/e2e`)로 다시 작성하고, 각 테스트에 대응하는 B-ID를 표기합니다.
