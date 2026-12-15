# 로컬에서 먼저 확인하기

처음 한 번 저장소를 가져온다. Python 3.10 이상이 필요하다.

```sh
git clone --branch staging https://github.com/sohuk1234-alt/-.git knowledge-studio
cd knowledge-studio
python tools/install_hooks.py
python tools/serve.py staging
```

브라우저에서 http://127.0.0.1:4174/-/ 를 연다. 이 명령은 현재 체크아웃의 내용만 제공한다. 브랜치를 자동 전환하지 않는다. 정적 서버는 루프백에만 바인딩하며 Pages의 프로젝트 주소 구조를 재현한다.

다음 아이디어는 새 터미널에서 시작한다.

```sh
cd knowledge-studio
git fetch origin
git worktree add -b feature/my-idea ../ks-my-idea origin/staging
cd ../ks-my-idea
python tools/serve.py dev
```

개발 주소는 http://127.0.0.1:4173/-/ 이다. 동시 실행하는 다른 개발 worktree에는 `--port 4180`처럼 별도 포트를 준다. 같은 포트의 과거 실험 기록이 필요 없는 검사는 새 브라우저 컨텍스트를 쓴다. 실제 데이터를 가져오지 않는다.

## 검사와 통합

```sh
python tests/content.py
python -m venv .venv
# macOS/Linux
. .venv/bin/activate
# Windows PowerShell에서는 .\.venv\Scripts\Activate.ps1
python -m pip install -r tests/requirements.txt
python -m playwright install chromium --only-shell
python tests/browser.py --course parliament
python tests/browser.py
```

Linux 실행기에서 시스템 라이브러리가 필요하면 Playwright의 `install --with-deps chromium --only-shell`을 사용한다. 기존 Chromium 실행 파일은 `CHROMIUM_EXECUTABLE` 환경 변수로 지정할 수 있다. 브라우저 검사는 매번 임시 포트 두 개와 새 프로필을 생성한다. 외부 운영 URL은 입력받지 않는다.

1. 변경 이유와 피드백을 feature/fix PR에 기록하고 staging을 대상으로 연다. 주요 상호작용을 브라우저에서 확인한다.
2. staging 통합 후보에서 전체 검사를 실행한다. staging에 반영한 뒤 그 SHA에서 다시 확인한다. CI는 읽기 권한으로만 검사한다.
3. 운영 반영 시 staging과 main 차이, 테스트 결과, 기존 운영 SHA와 후보 SHA를 사용자에게 제시한다. 명시적 승인 후 해당 후보만 반영하고 기존 Pages URL을 확인한다.
4. 코드 복구는 배포 직전 SHA를 기준으로 되돌림 PR을 만들어 검증 후 승인받는다. 브랜치 강제 이동을 피한다. 코드 복구로 브라우저 기록이 복원되지는 않는다. 이번 버전은 저장 형식을 바꾸지 않는다. 추후 변경 시 버전별 원본 백업, 구형 읽기 호환, 중단·재시도, 백업 복원 왕복을 검증한 뒤 이행한다.

로컬 pre-push 훅은 main 등 보호 대상, 삭제 및 비선형 갱신을 거부한다. 새 clone에서 한 번 설치하면 Git 공통 디렉터리를 통해 main을 포함한 모든 worktree에 적용된다. 기존 사용자 훅·hooksPath가 있으면 설치기가 보존하고 경로를 알려준다. 실제 훅 호출은 임시 저장소에서 `python tests/hooks.py`로 확인한다. API나 다른 클라이언트까지 강제하려면 저장소 규칙이 필요하며 권한 설정 변경은 별도 승인 대상이다.

## 콘텐츠 기준과 학습 위치

안정 버전 `1ee4957`을 Git에서 읽어 다섯 과목과 검색 색인 전체를 비교한다. 바이트가 달라진 페이지는 내장 JSON, 의회 카드·장·원본, 정적 본문·링크·데이터 속성을 필드별로 비교한다. 색인의 순서·본문·목적지도 검사한다. 실패한 위치는 원문과 대조하며 의도한 편집을 숨기기 위해 기준을 일괄 갱신하지 않는다. JS가 생성하는 신규 문구, 새 학술적 주장과 접근성은 별도 검토한다.

모든 키는 localStorage의 JSON이다. V4 소스에서 sessionStorage 사용은 발견되지 않았다. URL 경로가 달라도 같은 Origin이면 저장소를 공유한다.

| 키 | 저장 내용과 연결 기준 |
| --- | --- |
| knowledge-studio-recent-v1 | course, loc, label, target, time(ms). 포털에서 loc·target을 쿼리로 전달하며 과목 복귀 링크는 recent JSON을 전달한다. |
| parliament-final-v1 | 카드 id(예: 7-3) → new / known / missed. 검색은 장과 card-{id}로 이동한다. 인출 메모·진행 중 모의시험은 메모리에만 있다. |
| parliament-reading-v3 | size, highlight, font, theme 읽기 설정. |
| nk-final-exam-workspace-v1 | version, settings, records(문항 id → status, attempts, misses, last), exam(null 또는 ids, minutes, deadline, answers, grades, finished 등). 검색은 주차와 문항 id를 이용하여 페이지까지 연다. |
| us-imprint-v1 | week, mode, page, guideSection, guideView, fontSize, checks, notes, guideNotes. 주차 메모, r{주차}-{순번}, 공식 가이드 t/q/e+번호. 검색은 주차의 concept-/key- 0 기반 순번, guide- 1 기반 순번을 쓴다. |
| sea-imprint-v1 | w{주차}q{순번} 체크(bool), w{주차} 메모(문자열). sea-{순번}은 주차 내 여러 종류의 요소가 나타나는 DOM 순서다. |
| political-parties-imprint-v1 | mode, answers, done. 답안·완료 키는 {chapter.id}-{인출문항 0 기반 순번}. 검색은 chapter.id와 fact-/key-/case- 순번이다. |

동일 개수여도 순서형 항목을 이동하면 과거 기록과 검색이 다른 개념에 연결될 수 있다. 항목 순서를 바꿀 때는 기존 색인, 저장된 키와 사용자가 실제로 보게 되는 항목을 함께 비교한다.

## 측정

PR마다 아이디어 접수 시각, 첫 실행 가능한 미리보기 시각, 발견한 기존 오류, 콘텐츠 비교 결과, 복구 연습 여부·걸린 시간, 재사용한 모듈과 수동 단계 변화를 기록할 수 있다. 비교 실행이나 복구 연습이 없으면 미측정으로 남긴다.

## 첫 실험 · 의회정치론 7장

스테이징 서버를 켠 뒤 http://127.0.0.1:4174/-/Knowledge_Studio_V4/parliament/index.html?loc=7&target=7-3&lab=productivity 에서 **발의·가결 건수 바꿔보기**를 연다. 개발 worktree는 4173을 쓴다. 쿼리에서 `lab=productivity`를 빼면 기존 화면이다. 포털을 통해 다시 열 때도 기본 모드로 돌아온다.

`parliament/labs/productivity-v1.html`은 외부 의존성이 없는 단일 HTML이다. 다른 과목이나 프로젝트는 이 버전 파일을 독립적으로 열거나 제목을 붙인 iframe으로 포함할 수 있다. 입력은 같은 집단의 발의·가결 건수이며 출력은 가결률, 계산식, 기준 사례 대비 %p 차이다. 범위는 발의 0–100, 가결 0–발의 건수이다. 0건은 계산 불가로 처리한다. 기존 데이터를 읽거나 저장하지 않는다. 향후 호환되지 않는 판은 다른 파일 버전으로 추가하고 사용하는 쪽에서 명시적으로 선택한다. 검증은 `python tests/browser.py --course parliament`로 실행한다. 실제 통계나 입법의 질을 추정하는 모형은 아니다.
