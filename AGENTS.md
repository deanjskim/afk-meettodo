# AGENTS.md — 이 저장소에서 작업하는 코딩 에이전트용 규칙
- 외부 라이브러리, CDN, 빌드 도구를 추가하지 마세요. 순수 HTML/CSS/JS만 사용합니다.
- `<select>`, contenteditable, `target="_blank"`, alert/confirm/prompt, 파일 업로드, canvas를 쓰지 마세요 (채점 로봇이 다루지 못함).
- 모든 `<textarea>`/`<input>`에는 placeholder를 넣고, 클릭 요소는 `<button>`만 씁니다.
- 첫 화면의 버튼 순서(샘플로 체험하기 → 점검하기 → 수정 체크리스트 만들기)를 바꾸지 마세요.
- 단어·글자·문단·출처 수는 engine.js의 코드 계산만 사용하고, AI 결과가 이를 덮어쓰지 않게 하세요.
- AI 인용문은 반드시 quoteInDraft로 검증하세요.
- 작업 후 `node test.js`가 ALL PASS인지 확인하세요. API 키를 코드에 쓰지 마세요.
