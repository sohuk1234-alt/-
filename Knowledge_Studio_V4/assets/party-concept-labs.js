(() => {
  'use strict';
  const button = (key, label) => `<button type="button" data-choice-key="${key}" aria-pressed="false">${label}</button>`;
  const card = (title, body, state = '') => `<div class="cl-card" data-state="${state}"><strong>${title}</strong><small>${body}</small></div>`;
  const grid = markup => `<div class="cl-grid">${markup}</div>`;
  const actions = (label, markup) => `<div class="cl-actions" role="group" aria-label="${label}">${markup}</div>`;
  const signed = n => n > 0 ? '+' + n : String(n);
  function choices(root, initial, render) {
    const buttons = [...root.querySelectorAll('[data-choice-key]')];
    const select = key => {
      for (const item of buttons) item.setAttribute('aria-pressed', String(item.dataset.choiceKey === key));
      render(key);
    };
    for (const item of buttons) item.addEventListener('click', () => select(item.dataset.choiceKey));
    select(initial);
  }

  // All layouts show the same actors in fixed positions. Only the selected relations change.
  function circuit(name, nodes, paths, active, label) {
    const hot = new Set();
    for (const edge of paths) if (edge[3] === active) { hot.add(edge[0]); hot.add(edge[1]); }
    const head = `<svg class="cl-circuit" viewBox="0 0 640 245" role="img" aria-label="${label}">
      <defs><marker id="${name}-arrow" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto" markerUnits="userSpaceOnUse"><path d="M0 0 L8 4 L0 8 Z" fill="#1d5679"/></marker></defs>`;
    const edges = paths.map(([, , d, mode]) => {
      const on = mode === active;
      return `<path d="${d}" class="cl-edge${on ? ' on' : ''}"${on ? ` marker-end="url(#${name}-arrow)"` : ''}/>`;
    }).join('');
    return head + edges + nodes.map(([id,x,y,text]) =>
      `<rect class="cl-node${hot.has(id) ? ' on' : ''}" x="${x-85}" y="${y-23}" width="170" height="46" rx="8"/><text x="${x}" y="${y}">${text}</text>`
    ).join('') + '</svg>';
  }

  function demands(root, controls, result) {
    const plans = [
      ['교육비 지원 우선', ['교육비에 예산 2단위 배정', '교육환경에 예산 1단위 배정 · 일부 반영']],
      ['교육환경 개선 우선', ['교육비에 예산 1단위 배정 · 일부 반영', '교육환경에 예산 2단위 배정']]
    ];
    controls.innerHTML = actions('공약 우선순위', button('0',plans[0][0])+button('1',plans[1][0])+button('both','나란히 비교'));
    choices(root,'0', key => {
      const rows = key === 'both' ? plans : [plans[Number(key)]];
      result.innerHTML = grid(rows.map(([title,plan]) =>
        card(title,`학생 · ${plan[0]}<br>교사 · ${plan[1]}<br>납세자 · 추가 부담 없이 기존 예산 3단위 사용`,'active')).join(''));
    });
  }

  function origins(root, controls, result) {
    const nodes = [['inside',115,48,'의회 내 의원 집단'],['outside',115,196,'의회 밖 사회단체'],
      ['local',320,48,'지역 선거조직'],['candidate',320,196,'후보·의회 진출 추진'],['party',525,122,'정당 조직']];
    const paths = [['inside','local','M200 48 H232','inside'],['local','party','M405 48 H420 Q434 48 434 62 V122 H437','inside'],
      ['outside','candidate','M200 196 H232','outside'],['candidate','party','M405 196 H420 Q434 196 434 182 V122 H437','outside']];
    controls.innerHTML = actions('조직화의 출발점',button('inside','의회 내부 기원')+button('outside','의회 외부 기원'));
    choices(root,'inside',key=>{
      const inside=key==='inside';
      const label=inside?'의회 내 의원 집단이 지역 선거조직과 결합한다.':'노동조합 등 의회 밖 조직이 후보를 내고 의회 진출을 추진한다.';
      result.innerHTML=circuit('origin',nodes,paths,key,label)+`<p class="cl-outcome">${label} ${inside?'강의 사례 · 영국의 휘그와 토리':'강의 사례 · 1900년 영국 노동대표위원회'}</p>`;
    });
  }

  function cleavage(root, controls, result) {
    controls.innerHTML = actions('가상 노동 갈등의 조건', [
      ['identity','공통 이해를 인식함'],['organization','지속적으로 대변하는 조직이 있음'],['access','의회에 진입할 기회가 있음']
    ].map(([id,label])=>`<label><input type="checkbox" data-condition="${id}"${id==='access'?' checked':''}> ${label}</label>`).join(''));
    const checked = id => root.querySelector(`[data-condition="${id}"]`).checked;
    function render() {
      const identity=checked('identity'),organization=checked('organization'),access=checked('access');
      const mobilized=identity&&organization;
      const organize = mobilized ? '공통의 정체성과 지속적 조직이 결합함' :
        !identity&&!organization?'정체성과 조직이 모두 부족함':!identity?'조직 통로는 있으나 공유 정체성이 약함':'공통 이해는 인식하나 지속적 조직이 없음';
      result.innerHTML=grid(
        card('사회구조적 갈등','임금과 노동조건을 둘러싼 갈등은 모든 경우에 존재함','active')+
        card('정치적 조직화',organize,mobilized?'active':'blocked')+
        card('제도적 대표',!mobilized?'조직화 단계에서 막힘 · 제도 진입은 아직 판단할 수 없음':access?'의회 진입의 기회가 열림 · 의석은 보장되지 않음':'조직화됐지만 대표성 장벽이 높음',
          !mobilized?'waiting':access?'active':'blocked'));
    }
    controls.addEventListener('change',render);render();
  }

  function spatial(root, controls, result) {
    const parties = [['E',-100],['D',-50],['C',0],['B',50],['A',100]];
    controls.innerHTML = `<label for="concept-voter">유권자의 FTA 입장 <output id="concept-position" for="concept-voter">+40</output></label>
      <input class="cl-slider" id="concept-voter" type="range" min="-100" max="100" value="40" step="5">
      <small>−100 강한 반대 · 0 중립 · +100 강한 찬성</small>`+
      actions('대표 위치',button('40','+40 비교')+button('0','0 중립')+button('-40','−40 비교'));
    const slider=controls.querySelector('input');
    function render() {
      const p=Number(slider.value);
      controls.querySelector('output').textContent=signed(p);
      slider.setAttribute('aria-valuetext',signed(p));
      for (const item of controls.querySelectorAll('button')) item.setAttribute('aria-pressed',String(Number(item.dataset.choiceKey)===p));
      const distance = Math.min(...parties.map(([,pos])=>Math.abs(p-pos)));
      const nearest = parties.filter(([,pos])=>Math.abs(p-pos)===distance).map(([name])=>name).join('·');
      const scores = parties.map(([,pos])=>p*pos);
      const best = Math.max(...scores);
      const rank = p>0?'A':p<0?'E':'';
      result.innerHTML = grid(
        card('근접성 · '+nearest+'당',`가장 짧은 거리 ${distance}<br>`+parties.map(([n,pos])=>`${n}당 ${Math.abs(p-pos)}`).join(' · '),'active')+
        card(rank?'방향성 · '+rank+'당':'방향성 · 구분 불가',rank?`최고 방향×강도 점수 ${best}<br>`+parties.map(([n],i)=>`${n}당 ${signed(scores[i])}`).join(' · '):'중립 위치에서는 모든 점수가 0','active'))+
        `<p class="cl-label">정당 위치 · ${parties.map(([n,pos])=>n+'당 '+signed(pos)).join(' · ')}</p>`;
    }
    slider.addEventListener('input',render);
    controls.querySelectorAll('button').forEach(item=>item.addEventListener('click',()=>{slider.value=item.dataset.choiceKey;render()}));
    render();
  }

  function coalition(root, controls, result) {
    controls.innerHTML = actions('가상 의석 배분',button('0','A 55 · B 30 · C 15')+button('1','A 44 · B 41 · C 15'))+
      '<label><input type="checkbox" id="concept-ab" checked> A와 B가 연정을 검토할 수 있음</label>';
    let state = '0';
    const feasible = controls.querySelector('input');
    function render(key) {
      state=key;
      const [a,b,c]=key==='0'?[55,30,15]:[44,41,15];
      const cases=[['A 단독',a,true],['A + B',a+b,feasible.checked],['A + C',a+c,true],['B + C',b+c,true]];
      result.innerHTML='<div class="cl-list">'+cases.map(([name,seats,available])=>{
        const pass=seats>=51&&available;
        const outcome=!available?'정치적으로 제외한 조합':seats>=51?'과반':'과반 미달';
        return `<div class="cl-card" data-state="${pass?'active':'blocked'}"><strong>${name} · ${seats}석 · ${outcome}</strong><span class="cl-meter" data-state="${pass?'active':'blocked'}" aria-hidden="true"><i style="width:${seats}%"></i></span></div>`;
      }).join('')+'</div><p class="cl-outcome">'+(a>=51?'A가 단독으로 과반을 확보하므로 C 없이도 다수파를 만들 수 있다.':
        feasible.checked?'C가 참여하는 두 연합 모두 과반이지만, A+B도 과반인 대안이다.':
        'A+B를 제외하면 이 화면에서 제시한 과반 조합에는 모두 C가 포함된다.')+'</p>';
    }
    choices(root,state,render);
    feasible.addEventListener('change',()=>render(state));
  }

  function organization(root, controls, result) {
    const nodes=[['members',110,45,'당원·지역조직'],['leaders',110,196,'당 지도부'],['experts',320,45,'선거 전문가'],['candidate',320,196,'후보'],['voters',530,122,'유권자']];
    const paths=[['members','leaders','M110 68 V170','members'],['leaders','candidate','M195 196 H232','members'],
      ['candidate','voters','M405 196 H420 Q434 196 434 182 V122 H442','members'],
      ['experts','candidate','M320 68 V170','experts'],['candidate','voters','M405 196 H422 Q439 196 439 179 V131 H442','experts']];
    controls.innerHTML=actions('같은 정당의 선거운동 방식',button('members','당원·지역조직 중심')+button('experts','전문가·미디어 중심'));
    choices(root,'members',key=>{
      const member=key==='members';
      const route=member?'당원과 지역조직 → 당 지도부 → 후보 → 유권자':'여론조사·미디어 전문가 → 후보 → 유권자';
      result.innerHTML=circuit('organization',nodes,paths,key,route)+grid(
        card('동원 자원',member?'당비와 당원 활동':'여론조사와 미디어 전문성','active')+
        card('캠페인 운영',member?'지역조직과 당 관료 중심':'전문가와 후보 중심','active')+
        card('유권자와의 접점',member?'당원·지역조직의 직접 접촉':'미디어와 선거 메시지','active'));
    });
  }

  const templates = {
  "functions": "<figure class=\"figure concept-lab\" id=\"basic-lab-week-02\" data-concept-lab=\"demands\" aria-labelledby=\"basic-lab-week-02-heading\">\n<div class=\"cl-kicker\">개념 실습</div><h3 id=\"basic-lab-week-02-heading\">같은 요구를 가지고 서로 다른 공약 만들기</h3><p class=\"cl-lead\">학생은 교육비 지원, 교사는 교육환경 개선, 납세자는 추가 부담 억제를 요구한다. 기존 예산 3단위를 유지한 채 우선순위를 선택해 보자.</p>\n<div data-controls></div><div data-outcome aria-live=\"polite\"></div>\n<details class=\"cl-check\"><summary>세 집단의 요구를 듣기만 하면 왜 아직 이익집약이 아닐까?</summary><p>요구를 드러내는 것은 이익표출이다. 충돌하는 요구의 우선순위를 정해 실행할 정책 대안으로 묶는 것이 이익집약이다.</p></details>\n<figcaption class=\"caption\">CL-2 · 가상 예산과 정책 조합. 예산 단위는 교육용이고 실제 정책 효과는 예측하지 않는다.</figcaption></figure>",
  "origins": "<figure class=\"figure concept-lab\" id=\"basic-lab-week-03\" data-concept-lab=\"origins\" aria-labelledby=\"basic-lab-week-03-heading\">\n<div class=\"cl-kicker\">개념 실습</div><h3 id=\"basic-lab-week-03-heading\">누가 먼저 조직했는가?</h3><p class=\"cl-lead\">같은 조직도를 두고 정당의 출발점을 바꿔 보자. 실선과 화살표가 선택한 경로를 보여준다.</p>\n<div data-controls></div><div data-outcome aria-live=\"polite\"></div>\n<details class=\"cl-check\"><summary>지금 의회에 진출했다는 사실로 정당의 기원을 판단할 수 있을까?</summary><p>판단하려면 조직화가 의원 집단에서 시작됐는지, 노조·사회단체 같은 의회 밖 조직에서 시작됐는지 살펴야 한다.</p></details>\n<figcaption class=\"caption\">CL-2 · 뒤베르제의 두 경로를 도식화했다. 현실에서는 여러 경로가 결합할 수 있다.</figcaption></figure>",
  "cleavages": "<figure class=\"figure concept-lab\" id=\"basic-lab-week-04\" data-concept-lab=\"cleavage\" aria-labelledby=\"basic-lab-week-04-heading\">\n<div class=\"cl-kicker\">개념 실습</div><h3 id=\"basic-lab-week-04-heading\">갈등은 어디서 정치적으로 막히는가?</h3><p class=\"cl-lead\">임금과 노동조건을 둘러싼 갈등은 그대로 둔다. 집단 정체성과 조직화 조건, 의회 접근 기회를 따로 바꿔 보자.</p>\n<div data-controls></div><div data-outcome aria-live=\"polite\"></div>\n<details class=\"cl-check\"><summary>둘 다 의석이 없더라도, 조직화가 안 된 경우와 의회 진입이 막힌 경우는 어떻게 다를까?</summary><p>첫 경우는 공유 정체성 또는 지속적인 조직의 문제다. 둘째는 조직화된 요구가 대표성 장벽을 만난 경우다.</p></details>\n<figcaption class=\"caption\">CL-2 · 구조·정체성·조직과 대표성 장벽을 구별하는 모형. 실제 역사가 이 순서대로 진행되거나 의석이 생긴다는 뜻은 아니다.</figcaption></figure>",
  "ideology": "<figure class=\"figure concept-lab\" id=\"basic-lab-week-05\" data-concept-lab=\"spatial\" aria-labelledby=\"basic-lab-week-05-heading\">\n<div class=\"cl-kicker\">개념 실습</div><h3 id=\"basic-lab-week-05-heading\">같은 유권자, 두 가지 선택 기준</h3><p class=\"cl-lead\">+40에서 어떤 정당이 선택될지 먼저 예상해 보자. 유권자 하나와 다섯 정당의 위치를 두 모형에 똑같이 넣는다.</p>\n<div data-controls></div><div data-outcome aria-live=\"polite\"></div>\n<details class=\"cl-check\"><summary>+40에서 두 모형이 서로 다른 정당을 고르는 이유는?</summary><p>B당은 거리가 10으로 가장 짧다. 교육용 방향성 점수에서는 같은 찬성 방향의 A당이 입장 강도가 더 커 가장 높은 점수를 얻는다.</p></details>\n<figcaption class=\"caption\">CL-2 · 가상 FTA 사례. 방향×강도는 허용 범위 등 추가 조건을 생략한 단순화이며, 실제 투표를 예측하지 않는다.</figcaption></figure>",
  "systems": "<figure class=\"figure concept-lab\" id=\"basic-lab-week-06\" data-concept-lab=\"coalition\" aria-labelledby=\"basic-lab-week-06-heading\">\n<div class=\"cl-kicker\">개념 실습</div><h3 id=\"basic-lab-week-06-heading\">같은 15석, 달라지는 협상 조건</h3><p class=\"cl-lead\">C의 15석과 과반선 51석을 고정하고 의석 분포를 바꿔 보자. A와 B가 서로 연정을 검토할 수 있는지도 바꿀 수 있다.</p>\n<div data-controls></div><div data-outcome aria-live=\"polite\"></div>\n<details class=\"cl-check\"><summary>C가 포함된 연합이 모두 과반이면 C가 언제나 다수파 구성에 필수일까?</summary><p>A 단독으로 과반이거나 A+B가 가능한 경우 C가 없는 다수파 대안이 있다. 의석과 정치적으로 가능한 대안 연합을 함께 봐야 한다.</p></details>\n<figcaption class=\"caption\">CL-2 · 강의의 가상 의석 비교. 기준선은 51석이다. 과반은 실제 연정의 성립을 보장하지 않는다.</figcaption></figure>",
  "organization": "<figure class=\"figure concept-lab\" id=\"basic-lab-week-07\" data-concept-lab=\"organization\" aria-labelledby=\"basic-lab-week-07-heading\">\n<div class=\"cl-kicker\">개념 실습</div><h3 id=\"basic-lab-week-07-heading\">같은 정당, 바뀌는 선거운동 조직</h3><p class=\"cl-lead\">정당과 선거는 그대로 두고 동원에 의존하는 자원을 바꿔 보자. 연결선과 아래 세 항목으로 차이를 확인할 수 있다.</p>\n<div data-controls></div><div data-outcome aria-live=\"polite\"></div>\n<details class=\"cl-check\"><summary>선거가 같아도 왜 조직에서 중요해지는 사람이 달라질까?</summary><p>당비와 활동을 모으려면 당원·지역조직과 당 관료가 중요하다. 조사·미디어 전문성이 필요해지면 전문가와 후보의 역할이 커진다.</p></details>\n<figcaption class=\"caption\">CL-2 · 파네비안코의 이상형 비교. 선은 강조된 연결을 나타내며, 실제 영향력 수치가 아니다. 당원과 전문가가 함께 활동할 수 있다.</figcaption></figure>"
};
  for (const [chapter, markup] of Object.entries(templates)) {
    const host = document.getElementById(chapter + '-labs');
    if (!host) continue;
    if (chapter === 'systems') host.insertAdjacentHTML('beforeend', markup);
    else host.innerHTML = markup;
  }

  const labs = {demands,origins,cleavage,spatial,coalition,organization};
  for (const root of document.querySelectorAll('[data-concept-lab]')) {
    labs[root.dataset.conceptLab]?.(root,root.querySelector('[data-controls]'),root.querySelector('[data-outcome]'));
  }
  if (/^#basic-lab-week-0[2-7]$/.test(location.hash)) {
    const target = document.getElementById(location.hash.slice(1));
    if (target?.closest('[data-level][hidden]')) showMode(2, false);
    if (target) requestAnimationFrame(() => target.scrollIntoView({block:'start',behavior:'instant'}));
  }
})();
