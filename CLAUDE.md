# CLAUDE.md

Vue 2 SPA였던 vue-news를 Nuxt 4로 전환하면서 사용자 문제를 해결하는 프로젝트입니다.
요구사항의 기준 문서는 `docs/spec.md`입니다. 이 문서와 스펙이 충돌하면 스펙을 따르고, 충돌 사실을 보고합니다.

## 문서

- `docs/spec.md`: 사용자 문제(UP), 요구사항(REQ), 수용 기준(AC), 비기능 요구사항(NFR), 결정 이력(D, E)
- `docs/development-log.md`: 기술적 의사결정과 AI 협업 사례, 검증 결과
- `tests/baseline/README.md`: 기존 앱(`legacy-vue2` 태그) 기준선 측정 방법과 결과

## 기술 스택

Nuxt 4.7, Vue 3.5, TypeScript 5.9(strict), TanStack Vue Query 5, Pinia, zod(서버 전용), Vitest, Playwright 1.63, pnpm.
버전은 `package.json`을 기준으로 합니다. 의존성 추가와 버전 변경은 사전 승인이 필요합니다.

## 구조 규칙

- `app/`: 브라우저와 SSR에서 실행되는 코드입니다. 외부 API(HNPWA)를 직접 호출하지 않습니다.
- `server/`: BFF입니다. 외부 API 호출, 응답 검증(zod), 오류 정규화, HTML sanitize는 여기서만 수행합니다.
- `shared/`: 앱과 서버가 함께 쓰는 타입과 순수 함수만 둡니다.
- BFF 오류 응답은 항상 `data.kind`(`not_found`, `timeout`, `upstream_error`, `invalid_response`)를 가집니다.

## 상태 관리 규칙 (NFR-008)

- 서버 데이터는 TanStack Query 캐시에만 저장합니다. Pinia나 컴포넌트 상태에 복사하지 않습니다.
- Pinia에는 화면 간 탐색 맥락(`lastListCategory`, `lastSelectedItemId`)만 저장합니다.
- 쿼리 키에는 화면을 구분하는 값(카테고리, ID)을 반드시 포함합니다. `placeholderData`로 다른 키의 데이터를 보여 주지 않습니다 (REQ-002).
- BFF 호출에는 `useRequestFetch()`와 `retry: 0`을 사용합니다. 재시도 정책은 `app/plugins/vue-query.ts` 한 곳에서 관리합니다.
- 무한 스크롤의 페이지 상태(다음 페이지, 요청 중, 오류)는 `useInfiniteQuery`에서만 가져옵니다. 컴포넌트에 별도 로딩 상태를 두지 않습니다 (H-1).
- `refetch`, `fetchNextPage`를 사용자 조작으로 호출할 때는 `cancelRefetch: false`를 지정합니다. 기본값은 진행 중인 요청을 취소하고 다시 요청합니다.

## 코딩 규칙

- 컴포넌트는 `<script setup lang="ts">`와 Composition API를 사용합니다.
- `any`와 근거 없는 타입 단언(`as`)으로 타입 오류를 우회하지 않습니다. 외부 데이터는 타입 가드나 zod로 좁힙니다.
- 외부 HTML은 BFF에서 sanitize한 결과만 `v-html`로 렌더링합니다.
- 외부 링크는 http(s)만 허용하고 `rel="noopener noreferrer"`를 붙입니다.
- 코드 주석은 "왜"를 설명할 때만 작성하고, 관련 REQ/AC/NFR ID를 표기합니다.

## 검증 규칙

```bash
pnpm typecheck && pnpm lint && pnpm test && pnpm test:e2e
```

- 모든 변경은 위 검사를 통과해야 커밋합니다.
- 실제 HNPWA 스모크 테스트는 `pnpm test:e2e:real`로 따로 실행합니다. 외부 요청이 발생하므로 실행 전에 승인을 받습니다.
- E2E는 프로덕션 빌드를 fixture 모드(`NUXT_HN_MODE=fixture`)로 실행합니다. 실패와 지연은 쿠키 `hn-scenario`로 주입합니다 (`server/utils/fixture-scenario.ts`).
- 테스트 이름에 대응하는 AC ID를 표기합니다. 기존 앱 기준선과 비교하는 테스트는 B-ID도 표기합니다.
- 테스트를 통과시키기 위해 검증 조건을 완화하지 않습니다. 실행하지 않은 테스트를 통과했다고 기록하지 않습니다.
- Mock(fixture) 환경 결과와 실제 API 환경 결과를 구분해 기록합니다.
- 회귀 테스트를 추가할 때는 결함을 다시 넣었을 때 실패하는지 확인합니다(변이 확인).
- 목록 화면 확인은 개수가 아니라 해당 카테고리의 첫 제목으로 합니다. 개수는 이전 화면에서도 같을 수 있습니다.
- 모바일 가로 넘침은 `window.innerWidth`가 아니라 설정한 뷰포트 폭과 비교합니다. 모바일 에뮬레이션에서는 내용이 넘치면 innerWidth도 커집니다.

## 작업 승인 범위

다음 작업은 사전 승인을 받습니다.
- 의존성 추가, 제거, 버전 변경
- 스펙(요구사항, 수용 기준, 범위) 변경
- 브랜치 생성, push, force push, 태그 생성
- 배포(Vercel) 실행

승인된 Phase 계획 안의 커밋은 작업 단위마다 수행하고, 커밋 메시지에 관련 REQ/AC ID를 적습니다.

### 커밋 작성자 규칙

- author는 `dhhwang`, committer는 `Claude <noreply@anthropic.com>`입니다. 저장소 git 설정의 `author.*`, `committer.*`로 지정되어 있습니다.
- GitHub에 "dhhwang, Claude" 두 명만 표시되도록 `Co-Authored-By` 트레일러는 넣지 않습니다.
- 커밋 서명(Verified)은 committer 기준이므로 committer 설정을 바꾸지 않습니다.

## 금지 사항

- 스펙에 없는 기능 추가, 스펙과 무관한 리팩토링
- 운영 환경에서 fixture 모드 활성화 (NFR-009)
- 서버에서 QueryClient를 요청 간에 공유
- 추론을 확인된 사실처럼 기록하거나, 측정하지 않은 성능 수치 기록
