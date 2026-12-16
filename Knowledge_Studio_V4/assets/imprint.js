(() => {
  'use strict';
  const course = document.body.dataset.studio;
  const isUS = course === 'american';
  const isNK = course === 'inter-korean';
  const base = document.querySelector(isUS ? '#main' : isNK ? '#content' : '#view');
  const config = window.StudioReadings[course];
  if (isUS || isNK) {
    const style = document.createElement('link');
    style.rel = 'stylesheet';
    style.href = '../assets/party-reading-motion.css';
    document.head.append(style);
    const motion = document.createElement('script');
    motion.src = '../assets/party-reading-motion.js';
    document.head.append(motion);
  }
  const units = isUS ? Object.fromEntries(d.weeks.map(w => [w.n,w.title])) : isNK ? DATA.weeks : chapters;
  const label = n => isUS || isNK ? n+'주차' : '제'+n+'장';
  const unitId = n => config.map[n] || config.kind+'-'+String(n).padStart(2,'0');
  const current = () => isUS ? (state.page==='week' ? state.week : 0) : isNK ? week : ch;
  const testing = () => !isUS && (isNK ? mode==='exam' : mode==='test');
  const html = value => esc(String(value ?? ''));
  const panel = document.createElement('section');
  panel.className = 'imprint-reader';
  const tail = document.createElement('footer');
  tail.className = 'imprint-tail';
  base.before(panel);
  base.after(tail);
  const detail = (title,body) => '<details><summary>'+html(title)+'</summary>'+body+'</details>';
  const list = items => '<ul>'+items.map(x=>'<li>'+html(x)+'</li>').join('')+'</ul>';
  const ref = text => detail('출처 · 확신도','<p>'+html(text)+'</p>');
  function readingLink(n, position) {
    const id = unitId(n);
    return '<a class="party-reading-link" id="reading-'+html(id)+'-'+position+
      '" href="readings/'+html(id)+'.html?from='+position+'">맥락 읽기 →</a>';
  }
  function reading(n) {
    const id = unitId(n);
    const ready = config.ready.includes(id);
    const link = isUS || isNK ? readingLink(n,'end') :
      '<a href="readings/'+html(id)+'.html" target="_blank" rel="noopener noreferrer">새 탭에서 읽기 ↗</a>';
    return '<div class="imprint-end" data-unit="'+html(id)+'"><strong>'+label(n)+' 맥락 읽기</strong>'+
      (ready ? link : '<span>준비 중</span>')+'</div>';
  }
  function records(n) {
    if (isUS) {
      const w = d.weeks.find(item=>item.n===n);
      return {keys:w.keys, rows:w.concepts.map(([q,a,s,c])=>({q,a,s:s+' · CL-'+(c||1)})),
        memory:w.sentences.map(x=>x[0]), comparison:w.compare.map(x=>x.slice(0,2).join(' · ')),
        examples:w.cases.map(x=>x.slice(0,2).join(' · ')),question:w.q,
        context:w.logic.map(x=>x.slice(0,4).join(' → ')), insight:w.insight};
    }
    const selected = isNK ? Q.filter(x=>x.week===n) : cards.filter(x=>x.ch===n);
    const rows=selected.map(x=>isNK ? {q:x.question,a:x.answer,s:n+'주차 PPT '+x.pages+'쪽 · '+x.cl+' · '+x.verification} :
      {q:x.q,a:x.a,s:'제'+n+'장 '+x.n+'번 · '+x.t+' · '+(x.s||'기존 노트')});
    return {keys:[...new Set(selected.flatMap(x=>isNK ? x.keywords : x.k))],rows,
      memory:rows.slice(0,3).map(x=>x.a),question:rows[0].q,
      comparison:[],examples:[],context:[],insight:[]};
  }
  function study(n,minutes) {
    const data=records(n);
    let content='<h3>'+html(data.question)+'</h3><div class="imprint-keys">'+data.keys.map(k=>'<span>'+html(k)+'</span>').join('')+'</div>';
    if(minutes>=3) content+='<h3>핵심 문장</h3>'+list(data.memory);
    if(minutes>=10){
      if(data.context.length)content+='<h3>작동 원리</h3>'+list(data.context);
      if(data.comparison.length)content+='<h3>비교와 사례</h3>'+list([...data.comparison,...data.examples]);
      content+='<h3>개념과 근거</h3>'+data.rows.map(x=>detail(x.q,'<p>'+html(x.a)+'</p>'+ref(x.s))).join('');
    }
    if(minutes>=30){
      if(data.insight.length)content+='<h3>탐구</h3>'+list(data.insight);
      content+='<h3>무자료 기억 복원</h3><p>'+html(data.question)+'</p><textarea aria-label="기억 복원 답안" rows="5" placeholder="기억나는 내용을 적고 아래 답안과 비교하세요."></textarea>'+detail('답안 확인',list(data.memory));
    }
    if(minutes===60)content+='<h3>전체 근거 보기</h3>'+data.rows.map(x=>'<p><b>'+html(x.q)+'</b><br>'+html(x.a)+'</p><small>'+html(x.s)+'</small>').join('');
    return content;
  }
  function comparePanel(n) {
    const pairs={
      5:['의원 발의와 정부 제출','5-2-1','5-2-2'],
      6:['심의 권한과 실제 역량','6-3-1','6-3-2'],
      7:['원내 활동과 원외 활동','7-1-1','7-1-2'],
      8:['분점정부와 단점정부','8-2-1','8-2-2'],
      9:['감독 수단과 국정감사의 기능','9-2','9-3'],
      10:['입법부와 사법부의 한계','10-2','10-3'],
      11:['지원 제도와 보좌진의 역할','11-2','11-5'],
      12:['징계 절차와 심사 기구','12-3-1','12-3-2']
    };
    const [title,...ids]=pairs[n];
    const examples=ids.map(id=>cards.find(item=>item.id===id));
    return '<section class="imprint-pair"><h3>'+html(title)+'</h3><div class="imprint-options">'+
      ['첫 항목','둘째 항목','함께 비교'].map((name,i)=>'<button data-pair="'+i+'" aria-pressed="'+(i===0)+'">'+name+'</button>').join('')+'</div><div class="pair-grid">'+
      examples.map((c,i)=>'<article '+(i?'hidden':'')+'><b>'+html(c.q)+'</b><p>'+html(c.a)+'</p>'+ref(c.id+' · '+c.t+' · '+c.s)+'</article>').join('')+'</div></section>';
  }
  panel.addEventListener('click',event=>{
    const option=event.target.closest('[data-pair]');
    if(!option)return;
    panel.querySelectorAll('[data-pair]').forEach(b=>b.setAttribute('aria-pressed',String(b===option)));
    panel.querySelectorAll('.pair-grid article').forEach((node,i)=>{
      node.hidden=+option.dataset.pair!==2 && +option.dataset.pair!==i;
      if(!node.hidden)window.StudioMotion.enter(node);
    });
  });
  document.addEventListener('click', e=>{
    const link=e.target.closest('a.imprint-return');
    if(!link || document.body.classList.contains('studio-navigation-out') || e.defaultPrevented || e.button!==0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey)return;
    e.preventDefault();
    window.StudioMotion.navigate(link.href);
  });
  let active=0;
  function refresh(){
    const n=current();
    if(!n || testing()){panel.hidden=tail.hidden=true;active=0;return}
    panel.hidden=tail.hidden=false;
    if(active===n)return;
    active=n;
    tail.innerHTML=reading(n);
    const startLink = (isUS || isNK) && config.ready.includes(unitId(n)) ?
      '<p class="imprint-reading-start">'+readingLink(n,'start')+'</p>' : '';
    panel.innerHTML=startLink+(course==='parliament'?comparePanel(n):'')+'<details class="imprint-review"><summary>시간별 복습 · '+label(n)+'</summary><div class="imprint-options">'+
      [1,3,10,30,60].map(m=>'<button type="button" data-duration="'+m+'" aria-pressed="false">'+(m===60?'심층 탐구':m+'분')+'</button>').join('')+'</div><div class="imprint-body"></div></details>';
    panel.querySelector('[data-duration]').setAttribute('aria-pressed','true');
    panel.querySelector('.imprint-body').innerHTML=study(n,1);
  }
  panel.addEventListener('click',event=>{
    const choice=event.target.closest('[data-duration]');
    if(!choice)return;
    panel.querySelectorAll('[data-duration]').forEach(b=>b.setAttribute('aria-pressed',String(b===choice)));
    const body=panel.querySelector('.imprint-body');
    body.innerHTML=study(active,+choice.dataset.duration);
    const area=body.querySelector('textarea');
    if(area){
      const key='studio-recall-v1:'+course+':'+unitId(active);
      try{area.value=localStorage.getItem(key)||''}catch{}
      area.oninput=()=>{try{localStorage.setItem(key,area.value)}catch{area.title='브라우저 저장 불가'}};
    }
    window.StudioMotion.enter(body);
  });
  new MutationObserver(refresh).observe(base,{childList:true});
  refresh();
  if ((isUS || isNK) && /^#reading-week-\d{2}-(start|end)$/.test(location.hash)) {
    requestAnimationFrame(() => requestAnimationFrame(() => {
      const link = document.getElementById(location.hash.slice(1));
      if (!link) return;
      link.scrollIntoView({block:'center',behavior:'instant'});
      link.focus({preventScroll:true});
    }));
  }
  if(!isUS && !isNK){
    const wrap=document.querySelector('.wrap');
    const home=document.createElement('section');
    home.className='imprint-cover';
    home.innerHTML='<small>2026년 2학기 · 기말 대비</small><h1>의회정치론<br>기말 학습노트</h1><p>교재 5–12장 · 입법, 견제와 대표</p><button data-open-unit="5">학습 시작</button> <a href="#chapter-list">장 둘러보기</a><div id="chapter-list">'+Object.entries(units).map(([n,t])=>'<button data-open-unit="'+n+'">'+label(n)+'<br>'+html(t)+'</button>').join('')+'</div>';
    wrap.before(home);
    home.onclick=e=>{
      const button=e.target.closest('[data-open-unit]');
      if(!button)return;
      const n=Number(button.dataset.openUnit);
      document.querySelector('#chapters [data-ch="'+n+'"]').click();
      if(ch===n)document.getElementById('modes').scrollIntoView({block:'start'});
    };
  }
})();
