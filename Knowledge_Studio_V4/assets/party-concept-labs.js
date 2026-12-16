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

  const labs = {demands,origins,cleavage,spatial,coalition,organization};
  for (const root of document.querySelectorAll('[data-concept-lab]')) {
    labs[root.dataset.conceptLab]?.(root,root.querySelector('[data-controls]'),root.querySelector('[data-outcome]'));
  }
})();
