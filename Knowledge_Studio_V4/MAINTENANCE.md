# 인터랙티브 학습노트 수정 안내

- 각 과목 폴더의 `content.js`에서 문항, 답안, 키워드와 출처를 수정한다. 학습 기록과 검색 연결에 쓰이는 기존 문항 ID와 단원 번호는 유지한다. 기존 검색은 기존 학습 페이지를 가리키므로 새 노트의 개정 문항을 통합 검색에 반영할 때는 `assets/search-index.js`의 해당 항목도 갱신한다.
- 읽기 페이지는 `american/readings/week-09.html`, `inter-korean/readings/week-08.html`, `parliament/readings/chapter-05.html` 규격으로 저장한다. 의회정치론의 실제 주차가 확인되면 `assets/reading-map.json`에 장에서 주차로 매핑한다.
- 장문을 추가하거나 제거한 뒤 저장소 루트에서 `python3 prepare_readings.py`를 실행하고 생성된 `assets/reading-registry.js`를 같이 커밋한다. 읽기 페이지에서 복귀하는 링크는 `../imprint.html?loc=9`처럼 지정한다. 의회정치론의 `loc`은 교재 장 번호를 쓴다.
- 공통 복습 UI는 `assets/imprint.js`와 `assets/imprint.css`, 전환 효과는 `assets/imprint-motion.js`에서 관리한다. 과목별 화면은 해당 폴더의 `imprint.html`에 있다.
- 로컬에서 `python3 -m http.server 8000`을 실행하고 `http://localhost:8000/Knowledge_Studio_V4/`에 접속한다. 학습 모드, 검색, 읽기 링크와 복귀, 새로고침 후 기록을 확인한다. 학습 기록은 브라우저 프로필과 사이트 주소에 귀속된다.
