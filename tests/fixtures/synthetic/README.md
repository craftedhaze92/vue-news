# 합성 fixture

테스트를 위해 직접 만든 데이터입니다. 실제 HNPWA 응답(`tests/fixtures/hn`)과 섞지 않습니다.

| 파일 | 용도 |
|---|---|
| `item-malicious.json` | 본문에 XSS 시도를 담은 게시글입니다 (REQ-010). 공격이 성공하면 `window.__xss`에 값이 남습니다. |
| `item-long-pre.json` | 긴 제목, 긴 코드 줄(`pre`), 공백 없는 긴 URL을 담은 게시글입니다 (AC-012-3). 실제 fixture에는 `pre`가 없습니다. |

fixture 모드에서는 쿠키 규칙 `item/1=synthetic:item-malicious`로 이 파일을 응답으로 사용할 수 있습니다.
