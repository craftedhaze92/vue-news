# vue-news

Hacker News의 기술 뉴스(News), 커뮤니티 질문(Ask), 채용 정보(Jobs)를 탐색하는 웹 서비스입니다.
2021년에 만든 Vue 2 SPA를 **Nuxt 4 + TypeScript로 재구현**하면서, 기존 앱에서 실제로 재현한 사용자 문제를 해결했습니다.

> 이 프로젝트는 티피씨(TPC) 웹 프론트엔드 개발자 채용 과제(AI 활용 자유 주제)로 진행했습니다.
> 요구사항과 수용 기준은 [`docs/spec.md`](docs/spec.md), 검증 결과는 [`docs/verification.md`](docs/verification.md)에 있습니다.
>
> **배포 URL**: https://vue-news-three.vercel.app/news (Vercel, 실제 HNPWA API)
>
> **바로 보기**: [핵심 사용 흐름](#11-핵심-사용-흐름) · [이번 범위](#12-이번-범위) · [검증](#7-검증과-테스트) · [AI 활용 사례](#8-ai-활용-방식) · [남은 일](#10-남은-작업과-한계)

## 1. 해결한 문제

**대상 사용자**는 업무 중 짧은 시간에 HN의 기술 뉴스, 커뮤니티 질문, 채용 정보를 훑어보는 개발자입니다. 목록을 빠르게 오가며 관심 있는 글을 열어 보고, 다시 목록으로 돌아와 이어서 읽습니다.

이런 사용자가 게시글을 탐색할 때, 네트워크 실패나 빠른 조작이 있어도 **잘못된 정보를 보지 않고**, 게시글을 확인한 뒤에도 **탐색 맥락을 잃지 않도록** 하는 것이 목표였습니다.

기존 앱에서 같은 조건(저장된 응답 + 지연·실패 주입)으로 재현한 문제와 개선 결과입니다.

| 상황                                     | 기존 Vue 2 앱                                   | 개선된 Nuxt 4 앱                        |
| ---------------------------------------- | ----------------------------------------------- | --------------------------------------- |
| Ask 요청이 실패함                        | URL은 `/ask`인데 **News 목록이 표시됨**         | 오류 안내와 재시도 버튼                 |
| Ask 직후 Jobs 선택, Ask 응답이 늦게 도착 | Jobs 화면이 **Ask 목록으로 바뀜**               | Jobs 목록 유지                          |
| Ask 직후 News로 복귀                     | News 화면에 Ask 목록, **스피너가 끝나지 않음**  | News 목록, 로딩 종료                    |
| 첫 진입 시 요청 실패                     | 빈 화면                                         | 오류 안내와 재시도                      |
| 다른 게시글로 이동                       | **이전 게시글이 잠시 표시됨**, `undefined` 노출 | 로딩 표시 후 새 게시글                  |
| 존재하지 않는 게시글, 잘못된 주소        | 렌더 오류 또는 빈 화면                          | 안내 화면과 HTTP 404                    |
| 목록 → 상세 → 뒤로가기                   | 목록을 다시 요청하고 스크롤이 맨 위로           | 요청 없이 즉시 표시, 위치와 포커스 복원 |
| 외부 HTML 본문                           | 검증 없이 `v-html`                              | 서버에서 allowlist sanitize             |
| 모바일 터치 영역 (375×667)               | 탭 18px, 제목 17px                              | 44px 이상                               |

### 1.1 핵심 사용 흐름

카테고리를 탐색하고, 게시글을 확인한 뒤, 목록으로 돌아오는 흐름입니다 (spec F-1).

| 단계 | 사용자 조작                    | 기대 결과                                                             |
| ---- | ------------------------------ | --------------------------------------------------------------------- |
| 1    | `/`에 접속                     | `/news`로 이동하고 News 목록을 표시                                   |
| 2    | News, Ask, Jobs 중 하나를 선택 | 선택한 카테고리의 목록만 표시. 로딩, 실패, 빈 상태를 구분             |
| 3    | 목록 끝까지 스크롤             | 다음 페이지를 이어 붙이고 순번을 이어서 표시                          |
| 4    | 게시글 제목을 선택             | 외부 링크형은 원문을 새 탭으로, 텍스트형은 내부 상세 화면으로 이동    |
| 5    | 상세에서 목록으로 복귀         | 다시 요청하지 않고 즉시 표시, 읽던 위치와 선택한 게시글의 포커스 복원 |

### 1.2 이번 범위

| 구분      | 항목                                                                                                              | 이유                                                                                 |
| --------- | ----------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| 포함      | 목록, 상세, 사용자 정보, 로딩·오류·빈 상태와 재시도, 잘못된 주소 처리, 목록 복귀 시 위치 복원, 외부 HTML sanitize | 기존 앱에서 재현한 문제와 직접 연결된 범위입니다                                     |
| 포함 (P1) | 모바일 터치 영역                                                                                                  | 기존 앱을 375×667로 측정해 터치 영역이 18px 수준인 것을 확인했습니다                 |
| 추가      | 무한 스크롤, 목록 순번 표시                                                                                       | 진행 중 개발자 요청으로 추가했습니다. 스펙(REQ-013, I-2)을 먼저 고친 뒤 구현했습니다 |
| 제외      | 댓글 표시                                                                                                         | 핵심 흐름(목록 → 상세 → 복귀)을 먼저 완성하기 위해 다음 후보로 남겼습니다            |
| 제외      | 요청 제한, CDN 캐시                                                                                               | 공개 운영 단계의 과제이며 핵심 흐름의 정확성과 관계가 적습니다                       |
| 제외      | 로그인, 북마크, 다크 모드                                                                                         | 기존에 없던 기능이고 핵심 흐름 밖에 있습니다                                         |

자세한 범위와 제외 이유는 [`docs/spec.md`](docs/spec.md) 3절에 있습니다.

## 2. 작업 범위 구분

| 시기                    | 작업                                                                                | 위치                                         |
| ----------------------- | ----------------------------------------------------------------------------------- | -------------------------------------------- |
| 2021-08                 | Vue 2 앱 원본 작성 (Vue CLI)                                                        | `legacy-vue2` 태그 이전 커밋                 |
| 2023-05                 | GitHub Pages 배포, README                                                           | 〃                                           |
| 2026-08                 | 빌드 도구를 Vue CLI에서 Vite로 전환, 서브패스 라우팅 수정 (앱 로직은 2021년 그대로) | `legacy-vue2` 태그(`023123c`)                |
| **2026-12 (이번 과제)** | 분석, 스펙 작성, Nuxt 4 재구현, 개선, 검증                                          | `legacy-vue2` 이후 커밋 전체 (`e185579`부터) |

기존 앱은 다음 명령으로 확인할 수 있습니다.

```bash
git checkout legacy-vue2
```

## 3. 구조 비교

### 3.1 기존 Vue 2 앱의 데이터 흐름

```mermaid
flowchart LR
    subgraph Browser["브라우저 (Vue 2 SPA)"]
        Router["routes/index.js<br/>beforeEnter 가드 3개<br/>(카테고리마다 복사)"]
        Bus(("utils/bus.js<br/>Event Bus"))
        Store["store/ (Vuex)<br/>state.list 하나를<br/>세 카테고리가 공유"]
        Api["api/index.js<br/>axios"]
        Views["views/<br/>News · Ask · Jobs · Item · User"]
        Mixin["mixins/ListMixin<br/>mounted에서 스피너 종료"]
        Spinner["App.vue 전역 스피너"]
    end
    HN[("HNPWA API")]

    Router -- "① start:spinner" --> Bus
    Router -- "② dispatch FETCH_LIST" --> Store
    Store --> Api --> HN
    Store -- "③ state.list" --> Views
    Views --- Mixin
    Mixin -- "④ end:spinner" --> Bus
    Bus --> Spinner

    classDef problem fill:#fde2e2,stroke:#c0392b,color:#000
    class Store,Bus,Api problem
```

> 붉은색: 아래 문제가 생긴 지점입니다.

구조에서 생긴 문제는 다음과 같습니다.

- **세 카테고리가 `state.list` 하나를 공유합니다.** 늦게 도착한 응답이 현재 화면을 덮어쓰고, 실패하면 이전 카테고리 목록이 그대로 남습니다.
- **스피너의 시작(라우터)과 종료(View의 mixin)가 Event Bus로 분리되어 있습니다.** 화면 이동이 취소되면 종료 이벤트가 오지 않아 스피너가 남습니다.
- **오류를 `console.log`로만 처리합니다.** 화면에 실패를 알리거나 다시 시도할 방법이 없습니다.
- 브라우저가 외부 API를 직접 호출하고, 받은 HTML을 그대로 렌더링합니다.

### 3.2 개선된 Nuxt 4 앱의 데이터 흐름

```mermaid
flowchart LR
    subgraph App["app/ (SSR + 브라우저)"]
        Pages["pages/<br/>[category] · item/[id] · user/[id]"]
        Query["composables/<br/>useStoriesQuery 등"]
        Cache[("TanStack Query 캐시<br/>키: ['stories', 카테고리]<br/>60초 유지")]
        UI["components/<br/>QueryState: 로딩·오류·빈 상태<br/>StoryListFooter: 무한 스크롤"]
        Pinia[("Pinia browse store<br/>탐색 맥락만 저장")]
    end
    subgraph Server["server/ (Nitro BFF)"]
        Route["api/<br/>stories · items · users"]
        Client["utils/hn-client<br/>10초 타임아웃"]
        Check["utils/normalize (zod 검증)<br/>utils/sanitize (HTML)"]
    end
    HN[("HNPWA API")]
    FX[("tests/fixtures<br/>저장된 응답")]

    Pages --> Query --> Cache
    Pages --> UI
    Pages --> Pinia
    Cache -- "useRequestFetch" --> Route
    Route --> Client
    Client -- "live (기본값)" --> HN
    Client -. "fixture 모드 (개발·검증)" .-> FX
    Route --> Check

    classDef solved fill:#e3f6ec,stroke:#1e8449,color:#000
    class Cache,UI,Check solved
```

> 초록색: 기존 구조의 문제(붉은색)를 해결한 지점입니다.

같은 문제를 구조로 해결했습니다.

- **쿼리 키에 카테고리를 넣어 캐시를 분리합니다.** 화면은 현재 카테고리의 키만 구독하므로, 늦게 도착한 다른 카테고리 응답은 화면에 나타나지 않습니다.
- **로딩, 오류, 재시도 상태를 쿼리 상태에서 파생합니다.** 시작과 종료를 따로 호출하는 코드가 없어서 로딩이 끝나지 않는 경로 자체가 없습니다.
- **외부 API 호출, 응답 검증, HTML sanitize를 서버(BFF) 한 곳에서 처리합니다.** 브라우저에는 검증된 데이터만 전달됩니다.
- **서버 데이터는 TanStack Query에만, 화면 간 탐색 맥락(마지막으로 본 목록, 선택한 게시글)은 Pinia에만 둡니다.** 같은 데이터를 두 곳에서 관리하지 않습니다.

### 3.3 디렉터리 구조

<table>
<tr>
<th>기존 (Vue 2, <code>legacy-vue2</code>)</th>
<th>개선 (Nuxt 4)</th>
</tr>
<tr>
<td valign="top">
<pre>
src/
├─ routes/index.js   라우트 + 데이터 요청
├─ views/            화면 6개
│  ├─ NewsView, AskView, JobsView (동일)
│  ├─ ItemView, UserView
│  └─ ListView, CreateListView (미사용)
├─ components/       ListItem, TollBar,
│                    UserProfile, Spinner
├─ store/            Vuex (서버 데이터)
├─ mixins/ListMixin  스피너 종료
├─ utils/bus.js      Event Bus
└─ api/index.js      axios 직접 호출
</pre>
</td>
<td valign="top">
<pre>
app/
├─ pages/            파일 기반 라우팅
│  ├─ [category].vue News/Ask/Jobs 한 페이지 + validate
│  ├─ item/[id].vue
│  └─ user/[id].vue
├─ error.vue         404 화면
├─ components/       QueryState, StoryListItem,
│                    StoryListFooter, AppHeader,
│                    UserIcon
├─ composables/      쿼리, 화면 끝 감지, 404 상태 코드
├─ stores/browse.ts  Pinia (탐색 맥락만)
├─ plugins/          TanStack Query SSR, 오류 직렬화
└─ utils/            링크 규칙, 오류 변환
&nbsp;
server/              BFF
├─ api/              stories, items, users
└─ utils/            hn-client, normalize(zod), sanitize
&nbsp;
shared/              앱과 서버가 함께 쓰는 타입, 규칙
&nbsp;
tests/
├─ unit/             Vitest
├─ e2e/              Playwright (fixture)
├─ e2e-real/         Playwright (실제 API)
├─ baseline/         기존 앱 기준선 측정
└─ fixtures/         저장된 응답, 합성 데이터
</pre>
</td>
</tr>
</table>

## 4. 기술 스택과 선택 이유

| 기술                             | 선택 이유                                                                                             |
| -------------------------------- | ----------------------------------------------------------------------------------------------------- |
| Nuxt 4 (SSR) + Nitro 서버 라우트 | 직접 접근과 새로고침에서 완성된 화면 제공, 응답 검증과 sanitize를 서버 한 곳에서 처리                 |
| TypeScript (strict)              | 외부 데이터의 누락 필드를 컴파일 단계에서 드러냄. 서버 응답 타입이 클라이언트까지 자동 추론됨         |
| TanStack Vue Query               | 카테고리별 캐시 분리, 60초 캐시, 재시도, 무한 스크롤 페이지 관리를 선언적으로 처리                    |
| Pinia                            | 화면 사이에서 공유하는 탐색 맥락만 저장. 서버 데이터는 저장하지 않음                                  |
| zod (서버 전용)                  | HNPWA가 잘못된 요청에도 HTTP 200과 HTML을 반환하는 것을 확인해, 응답 형식 검증을 필수로 둠            |
| sanitize-html (서버 전용)        | 외부 HTML을 allowlist(p, a, i, pre, code)로 정리. 서버와 클라이언트 결과가 같아 하이드레이션이 안정적 |
| Vitest, Playwright               | 순수 로직은 단위 테스트, 사용자 흐름과 실패·지연 상황은 E2E                                           |

검토 후 도입하지 않은 기술도 있습니다.

- **Tailwind CSS**: 모바일 측정 결과 수정 범위가 터치 영역 정도로 작아서 scoped CSS로 해결했습니다.
- **Vuetify `v-infinite-scroll`**: Vuetify 전체 설치가 필요하고, TanStack Query와 별도로 로딩 상태를 관리하게 되어 직접 구현했습니다.

## 5. 실행 방법

### 요구 환경

- Node.js `^22.22.3`, `^24.15.0` 또는 `>=26.0.0`
- pnpm 9 이상 (권장, 버전 고정 없음). pnpm 9~12와 npm에서 설치와 검사 통과를 확인했습니다. 버전별 결과는 [`docs/verification.md`](docs/verification.md)에 있습니다.

npm을 쓸 때는 명령을 다음처럼 바꿉니다.

| pnpm                                       | npm                                              |
| ------------------------------------------ | ------------------------------------------------ |
| `pnpm install`                             | `npm install`                                    |
| `pnpm <스크립트>` (예: `pnpm dev:fixture`) | `npm run <스크립트>` (예: `npm run dev:fixture`) |
| `pnpm exec <명령>`                         | `npx <명령>`                                     |

npm은 `pnpm-lock.yaml`을 읽지 않아 이후 새 버전이 나오면 설치되는 버전이 달라질 수 있습니다. 검증한 버전 그대로 실행하려면 pnpm을 사용합니다.

### 설치

```bash
pnpm install
```

### 실행

실제 HNPWA API를 사용합니다.

```bash
pnpm dev
```

저장된 응답(fixture)을 사용합니다. 네트워크나 외부 API 상태와 관계없이 같은 화면을 볼 수 있습니다.

```bash
pnpm dev:fixture
```

프로덕션 빌드로 실행할 수도 있습니다.

```bash
pnpm build
```

```bash
pnpm preview:fixture
```

브라우저에서 `http://localhost:3000`에 접속합니다.

### fixture 모드란

**외부 API 대신 저장해 둔 응답 파일로 앱을 실행하는 개발·검증용 모드**입니다. 실제 사용자에게 제공하는 기능이 아니며, 운영 기본값은 `live`입니다.

- 2026-12-04에 수집한 실제 HNPWA 응답(`tests/fixtures/hn`)을 사용합니다. 응답 검증, 정규화, sanitize는 실제 모드와 같은 코드를 지납니다.
- 쿠키 `hn-scenario`로 실패와 지연을 주입할 수 있어, 실제 API로는 원할 때 만들 수 없는 상황을 재현합니다. 서버 단계에서 적용되므로 SSR 첫 진입 실패도 재현됩니다.
- 운영 영향이 없도록, 쿠키는 fixture 모드에서만 읽고 저장된 응답 파일은 배포 결과물에 포함되지 않습니다.

## 6. 핵심 기능 확인 방법

`pnpm dev:fixture`로 실행한 뒤 다음 흐름을 확인합니다.

1. News → Ask → Jobs를 빠르게 바꿔도 선택한 카테고리 목록만 표시됩니다.
2. 목록 끝까지 스크롤하면 다음 페이지가 이어 붙고, 순번이 이어집니다.
3. 텍스트형 게시글(예: Ask 목록)에 들어갔다가 뒤로가기를 하면, 요청 없이 이전 위치와 포커스로 돌아옵니다.

**실패와 지연을 직접 확인하려면** 브라우저 개발자 도구 콘솔에서 쿠키를 설정한 뒤 화면을 이동합니다.

```js
document.cookie = "hn-scenario=ask=500; path=/"; // Ask 목록 요청 실패
document.cookie = "hn-scenario=ask=delay:3000; path=/"; // Ask 응답 3초 지연
document.cookie = "hn-scenario=news/2=500; path=/"; // News 2페이지만 실패 (무한 스크롤)
document.cookie = "hn-scenario=; path=/; max-age=0"; // 해제
```

규칙은 `대상=동작`이고, 동작은 `500`, `timeout`, `invalid`, `empty`, `null`, `delay:<ms>`입니다. 자세한 형식은 `server/utils/fixture-scenario.ts`에 있습니다.

## 7. 검증과 테스트

**우선 확인한 조건**: 기존 앱에서 재현한 문제(실패 시 다른 카테고리 목록 표시, 늦은 응답의 화면 덮어쓰기, 끝나지 않는 로딩)를 가장 먼저 확인했습니다. 그다음은 실패 후 복구, 반복 조작(재시도 연타, 같은 페이지 중복 요청), 빈 값과 없는 리소스 순서입니다. 1절 표의 "기존 앱"과 "개선된 앱" 열이 같은 조건에서 측정한 기대와 실제 결과입니다.

**테스트가 결함을 잡는지 확인한 방법**: 핵심 구현을 일부러 지운 뒤 테스트가 실패하는지 확인했습니다(변이 확인 21건). 이 과정에서 효과를 검증하지 못하던 테스트를 찾아 고쳤습니다.

```bash
pnpm typecheck && pnpm lint && pnpm test
```

E2E는 프로덕션 빌드를 fixture 모드로 실행해 검증합니다. 처음 한 번은 Playwright 브라우저를 설치해야 합니다.

```bash
pnpm exec playwright install chromium
```

```bash
pnpm test:e2e
```

실제 HNPWA API 대상 스모크 테스트는 외부 요청이 발생하므로 따로 실행합니다.

```bash
pnpm test:e2e:real
```

**최근 결과**: 수용 기준 68개 중 67개는 자동 테스트로, 1개(AC-011-6)는 개발자 직접 확인으로 통과했습니다. 단위 테스트와 E2E(데스크톱, 모바일, fixture)는 Linux(2026-12-06)와 macOS(개발자 실행)에서 통과했습니다. 배포 URL 대상 실제 API 스모크 테스트와 직접 확인 체크리스트(실제 모바일 기기 포함)는 2026-12-04에 통과했습니다. 반복 실행에서 원인을 특정하지 못한 간헐 실패가 1회 있었고, 이후 625회 반복에서는 재현되지 않았습니다. 자세한 내용은 [`docs/verification.md`](docs/verification.md)에 있습니다.

## 8. AI 활용 방식

Claude Code와 협업했고, 다음 원칙으로 진행했습니다.

- **스펙 우선**: 코드를 작성하기 전에 문제, 요구사항, 수용 기준을 정의했습니다. 커밋 메시지에 관련 요구사항 ID를 적었습니다.
- **결정은 개발자가**: 렌더링 방식, 상태 관리 도구, 범위 변경(무한 스크롤, 순번 표시 등), 의존성 추가, 외부 요청, Git 작업은 모두 개발자 승인 후 진행했습니다.
- **추론과 사실 구분**: 코드만 보고 추론한 문제는 기존 앱에서 재현한 뒤에 사실로 기록했습니다.
- **실수도 기록**: AI가 잘못 작성한 측정 방법과 테스트를 발견하고 수정한 과정도 개발 로그에 남겼습니다.

**예상과 달랐던 대표 사례**

| 사례                      | 기대                       | 실제                                                                                     | 확인 방법과 조치                                                                                                |
| ------------------------- | -------------------------- | ---------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| 재시도 중복 (사례 5)      | 실패 시 요청 2회           | 요청 4회                                                                                 | 요청 시각을 기록해 ofetch 기본 재시도가 겹친 것을 찾았습니다. 재시도 정책을 QueryClient 한 곳으로 모았습니다    |
| SSR 실패 화면 (사례 6, 9) | 서버가 그린 오류 화면 유지 | 하이드레이션 불일치. 1차 수정 뒤에는 오류가 났던 화면에 돌아와도 오래된 오류가 남는 회귀 | 다음 단계 전에 1차 수정의 부작용을 재현해 회귀를 찾았습니다. 하이드레이션 중에만 마운트 시 재요청을 막았습니다  |
| 배포 직후 장애 (사례 23)  | 배포 URL 정상 동작         | BFF 전체 HTTP 500                                                                        | 첫 가설이 틀렸음을 로컬 재현으로 확인하고, Vercel 로그에서 런타임 차이(require(esm) 미지원)를 찾아 수정했습니다 |

**채택하지 않거나 바꿔 적용한 제안**: Vuetify와 Tailwind CSS는 검토 후 도입하지 않았고(4절), fixture 모드는 제거를 검토한 뒤 유지했습니다. Pinia 도입 지시는 서버 데이터를 TanStack Query에 두고 Pinia에는 탐색 맥락만 저장하는 방식으로 적용했습니다.

Claude Code가 만든 커밋은 author가 개발자, committer가 Claude입니다. 대표적인 판단 사례는 [`docs/development-log.md`](docs/development-log.md)에 있습니다.

## 9. 문서

| 문서                                                   | 내용                                                              |
| ------------------------------------------------------ | ----------------------------------------------------------------- |
| [`docs/spec.md`](docs/spec.md)                         | 사용자 문제, 요구사항, 수용 기준, 결정 이력, 기존 앱 기준선 측정  |
| [`docs/verification.md`](docs/verification.md)         | 수용 기준별 검증 기록, 전후 비교, 변이 확인, 직접 확인 체크리스트 |
| [`docs/development-log.md`](docs/development-log.md)   | 핵심 의사결정 요약, AI 협업 사례                                  |
| [`CLAUDE.md`](CLAUDE.md)                               | AI 협업 규칙 (구조, 상태 관리, 검증, 승인 범위)                   |
| [`tests/baseline/README.md`](tests/baseline/README.md) | 기존 앱 기준선 측정 방법                                          |

## 10. 남은 작업과 한계

- 배포 환경(Vercel)의 BFF에 요청 제한과 CDN 캐시를 적용하지 않았습니다.
- 캐시가 만료되면 불러온 모든 페이지를 다시 요청합니다(최대 10회).
- 무한 스크롤로 항목이 추가될 때 스크린리더에 추가 건수를 알리지 않습니다.
- 상세 화면의 댓글 표시는 범위에서 제외했습니다.
- 자동 테스트는 Linux와 macOS에서 실행했고, Windows에서는 실행하지 않았습니다. 모바일은 뷰포트 에뮬레이션으로 검증했고, 실제 기기는 직접 확인만 했습니다.
