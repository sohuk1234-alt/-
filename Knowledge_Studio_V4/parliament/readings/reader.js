(() => {
'use strict';
const main=document.querySelector('main');if(!main)return;
const sections=[...main.querySelectorAll(':scope > section')],cards=[...main.querySelectorAll('details')];
const chapter=(location.pathname.match(/chapter-(\d+)\.html$/)||[])[1]||'unknown';
const prefKey='ks-parliament-reader-prefs-v1',statusKey='ks-parliament-reader-status-v1:'+chapter;
function load(key,fallback){try{const v=JSON.parse(localStorage.getItem(key)||'null');return v&&typeof v==='object'&&!Array.isArray(v)?v:fallback}catch{return fallback}}
function save(key,v){try{localStorage.setItem(key,JSON.stringify(v));return true}catch{return false}}
let prefs=load(prefKey,{}),states=load(statusKey,{}),filter='all';
const el=(tag,cls,txt)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(txt!==undefined)n.textContent=txt;return n};
const btn=(txt,fn)=>{const b=el('button','',txt);b.type='button';b.addEventListener('click',fn);return b};
const bar=el('div','reading-progress');bar.setAttribute('aria-hidden','true');bar.append(el('i'));document.body.prepend(bar);
const tools=el('div','reader-tools');tools.setAttribute('role','group');tools.setAttribute('aria-label','읽기 설정');
const toc=el('nav','reader-toc');toc.setAttribute('aria-label','이 장의 목차');toc.append(el('strong','','이 장의 목차'));
const tocLinks=sections.map((s,i)=>{s.id='reader-section-'+(i+1);const a=el('a','',s.querySelector('h2')?.textContent||'단락 '+(i+1));a.href='#'+s.id;toc.append(a);return a});
const header=main.querySelector('header');header.before(tools);header.after(toc);
let size=Number(prefs.size);if(!Number.isFinite(size))size=18;size=Math.max(16,Math.min(24,size));
function applySize(){document.documentElement.style.setProperty('--reading-size',size+'px');prefs.size=size;save(prefKey,prefs)}
const smaller=btn('가−',()=>{size=Math.max(16,size-1);applySize()});smaller.setAttribute('aria-label','본문 글자 작게');
const bigger=btn('가+',()=>{size=Math.min(24,size+1);applySize()});bigger.setAttribute('aria-label','본문 글자 크게');applySize();
const tocButton=btn('목차',()=>{toc.hidden=!toc.hidden;tocButton.setAttribute('aria-expanded',String(!toc.hidden));if(!toc.hidden&&document.body.classList.contains('reader-focus')){document.body.classList.remove('reader-focus');focus.setAttribute('aria-pressed','false')}});tocButton.setAttribute('aria-expanded','true');
const focus=btn('집중 모드',()=>{const on=document.body.classList.toggle('reader-focus');focus.setAttribute('aria-pressed',String(on));if(on){filter='all';sel.value='all';update()}tocButton.setAttribute('aria-expanded',String(!on&&!toc.hidden))});focus.setAttribute('aria-pressed','false');
const review=btn('시험 점검',()=>sections.find(s=>s.querySelector('details'))?.scrollIntoView({block:'start'}));
const percent=el('span','reader-count','읽기 0%');tools.append(smaller,bigger,tocButton,focus,review,percent);
const flow=header.querySelector('.flow');if(flow){const parts=flow.textContent.split(/\s*→\s*|\s*↔\s*/).filter(Boolean);const separators=flow.textContent.match(/→|↔/g)||[];if(parts.length>1){const original=flow.textContent;const wrap=el('div','flow flow-steps');wrap.setAttribute('aria-label',original);parts.forEach((p,i)=>{if(i)wrap.append(el('span','flow-arrow',separators[i-1]||'→'));const n=el('div','flow-step');n.append(el('span','',String(i+1).padStart(2,'0')),document.createTextNode(p));wrap.append(n)});flow.replaceWith(wrap)}}
const labels={new:'미학습',review:'복습 필요',done:'이해 완료'};
const reviewTools=el('div','review-tools'),sel=el('select');sel.setAttribute('aria-label','문항 이해도 필터');
[['all','전체 문항'],['new','미학습'],['review','복습 필요'],['done','이해 완료']].forEach(([v,l])=>{const o=el('option','',l);o.value=v;sel.append(o)});
const count=el('span','review-count');count.setAttribute('aria-live','polite');
function getState(i){const v=states[i];return Object.prototype.hasOwnProperty.call(labels,v)?v:'new'}
function update(){let done=0,need=0,visible=0;cards.forEach((c,i)=>{const s=getState(i);c.dataset.status=s;c.hidden=filter!=='all'&&s!==filter;if(!c.hidden)visible++;if(s==='done')done++;if(s==='review')need++;const label=c.querySelector('.status-label');if(label)label.textContent=labels[s];c.querySelectorAll('.status-buttons button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.value===s)))});count.textContent='이해 '+done+'/'+cards.length+' · 복습 '+need+' · 표시 '+visible}
cards.forEach((c,i)=>{const summary=c.querySelector('summary');const tag=el('span','status-label');summary.append(tag);const buttons=el('div','status-buttons');buttons.setAttribute('role','group');buttons.setAttribute('aria-label','이 문항의 이해도');Object.entries(labels).forEach(([v,l])=>{const b=btn(l,()=>{states[i]=v;const saved=save(statusKey,states);update();if(!saved)count.textContent+=' · 저장 불가(현재 세션만)'});b.dataset.value=v;buttons.append(b)});c.append(buttons)});
sel.addEventListener('change',()=>{filter=sel.value;update()});
const expand=btn('답안 펼치기',()=>cards.forEach(c=>{if(!c.hidden)c.open=true}));
const collapse=btn('답안 접기',()=>cards.forEach(c=>{if(!c.hidden)c.open=false}));
reviewTools.append(sel,expand,collapse,count);const firstReview=sections.find(s=>s.querySelector('details'));if(firstReview)firstReview.querySelector('h2').after(reviewTools);update();
let queued=false;function scrollUpdate(){queued=false;const max=document.documentElement.scrollHeight-window.innerHeight;const pct=max>0?Math.round(Math.max(0,Math.min(1,window.scrollY/max))*100):100;bar.firstChild.style.width=pct+'%';percent.textContent='읽기 '+pct+'%';let current=0;sections.forEach((s,i)=>{if(s.getBoundingClientRect().top<=155)current=i});tocLinks.forEach((a,i)=>{if(i===current)a.setAttribute('aria-current','true');else a.removeAttribute('aria-current')})}
function schedule(){if(!queued){queued=true;requestAnimationFrame(scrollUpdate)}}window.addEventListener('scroll',schedule,{passive:true});window.addEventListener('resize',schedule);main.addEventListener('toggle',schedule,true);schedule();
})();
