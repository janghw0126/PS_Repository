---
name: notion-ps-page
description: 레포(origin/main)에 올라온 백준·프로그래머스 풀이 코드로 Notion "문제 풀이" DB에 풀이 페이지를 만들거나, GitHub Actions가 만든 페이지의 빈칸(접근·회고·요약·오답노트)을 채운다. "10808 노션에 올려줘", "이 문제 풀이 페이지 만들어줘", "노션에 정리해줘"처럼 문제 번호나 제목으로 노션 페이지를 요청할 때 사용한다.
---

# 문제 풀이 Notion 페이지 만들기

사용자가 문제 번호(또는 제목)를 주면, GitHub `origin/main`에 올라온 README와 코드를 읽어서
Notion "문제 풀이" DB에 페이지 하나를 만든다. Notion 도구는 **notion-personal** MCP(`mcp__notion-personal__*`)를 쓴다.

## 고정 정보

- DB: 문제 풀이 (상위 페이지: 알고리즘)
  - DB URL: https://app.notion.com/p/429990656eef80469387ff364bc95784
  - data source: `collection://42999065-6eef-8026-98af-000b54a4322b`
- 속성
  - `이름` (title): `"<번호>. <제목>"` 예) `10808. 알파벳 개수`
  - `유형` (multi_select): 문제 분류
  - `푼 날짜` (date): README `### 제출 일자`의 날짜(시간 제외). 예) `2026년 12월 04일 14:44:34` → `2026-12-04`
  - `플랫폼` (select): 레포 최상위 폴더로 정한다. `백준`→백준, `프로그래머스`→프로그래머스, `SWEA`→SWEA, `goormlevel`/`구름`→구름. 새 사이트면 옵션을 추가한다.
- 형식 기준 페이지(샘플): https://app.notion.com/p/42c990656eef817b84fdce0ea4387c79

## 절차

1. **최신 코드 가져오기**
   ```bash
   git fetch origin main -q
   ```
   로컬 작업 트리가 아니라 항상 `origin/main`을 기준으로 읽는다.

2. **문제 폴더 찾기**
   - 폴더 구조: `<사이트>/<티어·레벨>/<번호>. <제목>/` (사이트: 백준, 프로그래머스, SWEA, goormlevel 등)
   - 폴더 이름의 공백이 일반 공백이 아니라 U+2005(특수 공백)인 경우가 많다. 경로를 직접 타이핑하지 말고 번호로 찾아서 그대로 쓴다.
   ```bash
   git -c core.quotepath=false ls-tree -r --name-only origin/main | grep '/<번호>\.'
   ```
   ```bash
   git -c core.quotepath=false ls-tree -r --name-only origin/main | grep '/<번호>\.' | while IFS= read -r f; do echo "=== $f"; git show "origin/main:$f"; echo; done
   ```
   - 못 찾으면 페이지를 만들지 말고, 아직 origin/main에 없다고 알린다(아직 push 안 됐을 수 있음).
   - 같은 번호가 여러 개(예: 백준과 프로그래머스)면 어느 것인지 묻는다.
   - 한 폴더에 코드 파일이 여러 개(언어별)면 모두 코드 섹션에 넣는다.

3. **중복 확인**
   `notion-query-data-sources`(또는 `notion-search`)로 DB에 같은 번호로 시작하는 `이름`이면서 `플랫폼`이 같은 페이지가 있는지 본다(사이트가 다르면 번호가 겹쳐도 다른 문제).
   - 보통은 GitHub Actions(`.github/workflows/notion-sync.yml`)가 push 때 이미 페이지를 만들어 둔다. 이 페이지는 **접근·회고가 빈칸**이고 문제 요약에 README 원문이 들어 있다.
   - 페이지가 있으면 새로 만들지 말고 fetch한 뒤 `notion-update-page`의 `update_content`로 **빈칸만 채운다**: 접근(아래 템플릿 기준), 회고, 문제 요약(원문을 2~3문장 요약으로 교체). 사용자가 틀린 이유를 말했으면 오답노트도 채운다. 이미 사용자가 적은 내용은 건드리지 않는다.
   - 페이지가 없으면(Actions 실패, 예전 문제 등) 아래 4~5단계대로 새로 만든다.

4. **유형 정하기**
   - 백준 README: `### 분류` 아래 줄을 쉼표로 나눈 값 그대로.
   - 프로그래머스 README: `### 구분`(예: `코딩테스트 연습 > 해시`)의 마지막 항목. 기존 옵션 중 같은 뜻이 있으면 그것을 쓴다(예: 해시 → `해시를 사용한 집합과 맵`, 정렬 → `정렬`, 완전탐색 → `브루트포스 알고리즘`, 동적계획법 → `다이나믹 프로그래밍`, 깊이/너비 우선 탐색 → `깊이 우선 탐색`/`너비 우선 탐색`).
   - DB에 없는 값이면 먼저 data source를 fetch해 현재 옵션을 확인한 뒤, `notion-update-data-source`의 `ALTER COLUMN "유형" SET MULTI_SELECT(...)`로 **기존 옵션을 모두 나열하고** 새 옵션을 추가한다(빠뜨린 옵션은 삭제된다).

5. **페이지 만들기**
   `notion-create-pages`, parent = `{"type":"data_source_id","data_source_id":"42999065-6eef-8026-98af-000b54a4322b"}`,
   properties = `{"이름": "<번호>. <제목>", "유형": "[\"구현\", \"문자열\"]", "플랫폼": "백준", "date:푼 날짜:start": "2026-12-04", "date:푼 날짜:is_datetime": 0}`.
   본문은 아래 템플릿을 따른다.

6. **결과 알리기**: 페이지 링크, 붙인 유형, 새로 추가한 유형 옵션이 있으면 그것까지 짧게 말한다.

## 본문 템플릿

````markdown
## 문제 정보

- 난이도: <Bronze IV / level 1 등 README 제목의 [] 안>
- 문제 링크: [<백준|프로그래머스> <번호>](<README의 문제 링크>)
- 성능: <README 성능 요약>, <언어>
- 제출 일자: <date start="YYYY-MM-DD" />

## 문제 요약

<README 문제 설명/입력/출력을 2~3문장으로 요약. 원문 HTML을 그대로 붙이지 않는다>

## 접근

- <코드를 읽고 핵심 아이디어를 2~4줄로>
- <시간 복잡도와 그게 충분한 이유>

## 코드

```<언어>
<코드 파일 전체를 수정 없이>
```

## 오답노트

<callout icon="📝" color="red_bg">
틀렸거나 헤맨 부분이 있으면 여기에 적기
</callout>

- 틀린 이유: 
- 놓친 조건 / 반례: 
- 고친 방법: 
- 다음에 체크할 것: 

## 회고

- <더 나은 풀이나 개선점이 있으면 1~2줄. 없으면 짧게>

## 출처

- GitHub: `<폴더 경로>/` (origin/main)
````

## 오답노트 작성 규칙

- 사용자가 틀린 이유, 반례, 헤맨 점을 말해 주면 그 내용으로 오답노트 칸을 채운다.
- 말해 주지 않았으면 칸을 비워 둔다. 코드만 보고 틀린 이유를 지어내지 않는다.
- 나중에 "오답노트 채워줘"라고 하면 `notion-update-page`의 `update_content`로 해당 줄만 고친다.

## 주의

- 코드는 레포에 있는 그대로 넣는다(리팩터링하지 않음). 개선 아이디어는 회고에만 쓴다.
- Notion 마크다운이 처음이면 `notion://docs/notion-flavored-markdown-spec`을 fetch해서 문법을 확인한다.
