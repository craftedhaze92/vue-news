# vue-news

해커뉴스(Hacker News) API로 뉴스, Ask HN, Jobs 리스트를 보여주는 Vue 앱.

## 스택

Vue 2.7 + Vue Router 3 + Vuex 3. axios로 [HN API](https://api.hnpwa.com)에서 데이터 받아와서 리스트로 뿌려주고, vue-router로 상세 화면 이동.

빌드는 Vite, 패키지 매니저는 pnpm.

## 실행

```
pnpm install
pnpm dev
```

## 빌드

```
pnpm build
```

`dist/`에 결과물이 나온다. 배포는 이 내용을 리포 루트로 복사해서 커밋하는 방식(GitHub Pages가 루트를 그대로 서빙).

## 링크

https://craftedhaze92.github.io/vue-news/
