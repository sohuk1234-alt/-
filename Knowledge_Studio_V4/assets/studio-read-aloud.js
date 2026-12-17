(function studioReader(){
  'use strict';
  if(window.__studioReaderLoaded)return;
  window.__studioReaderLoaded=true;
  function init(){
    if(document.getElementById('studio-read-aloud'))return;
    if(!document.body || !('speechSynthesis' in window) || !('SpeechSynthesisUtterance' in window))return;
    const synth=window.speechSynthesis, key='studio-read-aloud-v1';
    let prefs={rate:.95,voice:'',scroll:true};
    try{prefs={...prefs,...JSON.parse(localStorage.getItem(key)||'{}')}}catch{}
    prefs.rate=Math.max(.7,Math.min(1.6,Number(prefs.rate)||.95));
    const save=()=>{try{localStorage.setItem(key,JSON.stringify(prefs))}catch{}};
    const host=document.createElement('div');host.id='studio-read-aloud';host.dataset.noRead='true';
    const shadow=host.attachShadow({mode:'open'});
    shadow.innerHTML=`<style>
    :host{all:initial;position:fixed;right:16px;bottom:max(16px,env(safe-area-inset-bottom));z-index:2147483000;font:14px/1.5 -apple-system,BlinkMacSystemFont,"Noto Sans KR",sans-serif;color:#292925}
    *{box-sizing:border-box}button,select,input{font:inherit}button{cursor:pointer;border:1px solid #dedbd3;background:#fff;border-radius:10px;color:#292925;padding:8px 10px;min-height:36px}button:disabled{opacity:.45;cursor:default}button:focus-visible,select:focus-visible,input:focus-visible{outline:2px solid #776448;outline-offset:2px}
    .launcher{float:right;background:#302d28;color:white;box-shadow:0 3px 16px #0002;border:0;padding:12px 16px;font-weight:650;border-radius:24px}.panel{clear:both;width:min(370px,calc(100vw - 32px));max-height:calc(100dvh - 80px);overflow:auto;background:#fff;border:1px solid #ddd9d0;border-radius:16px;box-shadow:0 10px 38px #0002;padding:15px}.panel[hidden]{display:none}
    .top,.row{display:flex;align-items:center;gap:6px;flex-wrap:wrap}.top{justify-content:space-between;margin-bottom:12px}.top strong{font-size:16px}.label{display:block;font-size:12px;color:#625e55;margin-top:10px;margin-bottom:4px}select{width:100%;padding:7px;border:1px solid #dedbd3;border-radius:8px;background:#fff;color:inherit}.primary{background:#302d28;color:#fff;flex:1}.small{font-size:12px;color:#6c675e;margin:6px 0}.sentence{padding:10px;background:#f5f1e8;border-radius:8px;max-height:100px;overflow:auto;margin:10px 0;overflow-wrap:anywhere}.row input[type=range]{flex:1;min-width:70px;accent-color:#776448}.progress{width:100%;height:5px;accent-color:#776448}.status{min-height:20px;font-size:12px;color:#625e55}.close{border:0;font-size:18px;padding:2px 8px}.toggle{display:flex;gap:6px;align-items:center;margin:8px 0;font-size:12px} @media print{:host{display:none}}
    </style><button class="launcher" id="open" type="button" aria-expanded="false">🔊 소리 내어 읽기</button><section class="panel" id="panel" hidden aria-label="학습노트 음성 재생"><div class="top"><strong>소리 내어 읽기</strong><button class="close" id="close" aria-label="닫기">×</button></div><div class="row"><button id="play" class="primary">▶ 현재 노트 읽기</button><button id="selected">선택 읽기</button></div><div class="row" style="margin-top:6px"><button id="prev">이전 문장</button><button id="next">다음 문장</button><button id="stop">정지</button></div><div id="sentence" class="sentence">읽을 노트를 열거나 본문을 선택하세요.</div><progress class="progress" id="progress" value="0" max="1"></progress><div class="status" id="status" role="status"></div><label class="label" for="voice">한국어 목소리</label><select id="voice"></select><div class="row" style="margin-top:6px"><button id="preview">목소리 미리 듣기</button></div><p class="small">설치된 음성 우선 · 온라인 음성은 브라우저 서비스 이용</p><label class="label" for="rate">재생 속도</label><div class="row"><input type="range" id="rate" min=".7" max="1.6" step=".05"><output id="speed"></output></div><label class="toggle"><input id="scroll" type="checkbox">읽는 문단으로 자동 이동</label></section>`;
    document.body.append(host);
    const $=id=>shadow.getElementById(id), panel=$('panel');
    const style=document.createElement('style');style.textContent='.studio-ra-active{outline:2px solid #cbb58a!important;outline-offset:3px;border-radius:4px} @media print{.studio-ra-active{outline:none!important}}';
    document.head.append(style);
    let voices=[],queue=[],at=0,session=0,playing=false,paused=false,active=null,selection=null,previewing=false,timer=0,currentUtterance=null;
    const clean=s=>String(s||'').replace(/\s+/g,' ').trim();
    const excluded='[hidden],[inert],[aria-hidden="true"],nav,footer,button,select,textarea,input,svg,script,style,[data-no-read],form,[role="dialog"],.examcard,.flash,.quiz,.concept-lab,.imprint-end,.imprint-tail,.studio-back,.studio-return,.cloze,.blank,.source-note,.source,.anslabel,.tags,.tag,.key,.muted';
    const visible=e=>{if(!e?.isConnected||!e.getClientRects().length||e.closest(excluded))return false;for(let a=e;a&&a!==document.body;a=a.parentElement){const st=getComputedStyle(a);if(st.display==='none'||st.visibility==='hidden'||st.visibility==='collapse'||st.opacity==='0'||st.contentVisibility==='hidden')return false;if(a.tagName==='DETAILS'&&!a.open){const summary=Array.from(a.children).find(x=>x.tagName==='SUMMARY');if(!summary||!summary.contains(e))return false}}return true};
    const assessment=()=>{try{if(typeof mode!=='undefined'&&['exam','test','flash','blank','cloze','random'].includes(mode))return true;if(typeof state!=='undefined'&&state?.page==='guide'&&state?.guideView==='test')return true}catch{}return false};
    const candidate='h1,h2,h3,h4,h5,p,li,dt,dd,blockquote,summary,td,th,.question,.answer,.answer-line,.seq,.keyword,.def,.logic,.term,.chip,.imprint-keys span';
    function textOf(e){const walk=document.createTreeWalker(e,NodeFilter.SHOW_TEXT);let t='',n;while((n=walk.nextNode())){const p=n.parentElement;if(p&&visible(p))t+=n.nodeValue}return clean(t)}
    function refreshVoices(){
      const all=synth.getVoices();voices=all.filter(v=>/^ko(?:[-_]|$)/i.test(v.lang));
      const score=v=>(v.localService?100:0)+(/premium|enhanced|향상|프리미엄|natural|neural/i.test(v.name)?50:0)+(v.default?5:0);
      voices.sort((a,b)=>score(b)-score(a));
      const selected=prefs.voice;$('voice').replaceChildren();
      if(!voices.length){const o=new Option('기기 기본 한국어 음성','');$('voice').append(o)}
      else {for(const v of voices){$('voice').append(new Option(v.name+(v.localService?' · 기기':' · 온라인'),v.voiceURI))}}
      if(voices.length&&!voices.some(v=>v.localService)&&!voices.some(v=>v.voiceURI===selected))$('voice').prepend(new Option('기기 음성 없음 · 온라인 음성 직접 선택',''));
      $('voice').value=voices.some(v=>v.voiceURI===selected)?selected:voices.find(v=>v.localService)?.voiceURI||'';
    }
    function split(s){s=clean(s);if(!s)return[];let parts;try{parts=[...new Intl.Segmenter('ko',{granularity:'sentence'}).segment(s)].map(x=>x.segment.trim())}catch{parts=s.match(/[^.!?。！？]*[.!?。！？]+|[^.!?。！？]+$/g)||[s]}return parts.flatMap(p=>{if(p.length<=260)return[p];const words=p.split(' '),out=[];let chunk='';for(const w of words){if(chunk&&chunk.length+w.length>220){out.push(chunk);chunk=''}chunk+=(chunk?' ':'')+w}if(chunk)out.push(chunk);return out}).filter(Boolean)}
    function roots(){
      const course=document.body.dataset.studio, reading=/\/readings\//.test(location.pathname);
      if(reading)return [...document.querySelectorAll('main')].filter(visible);
      if(course==='sea'){const weeks=[...document.querySelectorAll('.week')].filter(visible);if(weeks.length)return weeks}
      if(course==='parties'){const cover=[...document.querySelectorAll('.chapter-cover')].filter(visible);const current=cover.filter(e=>e.getBoundingClientRect().top<=innerHeight*.5).pop()||cover[0];let chapter=current?.closest('section[id],article[id],.chapter');if(!chapter&&current){try{chapter=data.chapters.map(c=>document.getElementById(c.id)).find(e=>e?.contains(current))}catch{}}if(chapter)return [chapter]}
      const specific=[...document.querySelectorAll('.imprint-reader,#main,#content,#view')].filter(visible);
      if(specific.length)return specific.filter(e=>!specific.some(a=>a!==e&&a.contains(e)));
      const main=[...document.querySelectorAll('main')].filter(visible);
      return main;
    }
    function gather(){
      const result=[],seen=new Set();if(assessment())return result;
      for(const root of roots()){
        if(!visible(root))continue;
        for(const e of root.querySelectorAll(candidate)){
          if(seen.has(e)||!visible(e))continue;
          if(Array.from(e.querySelectorAll(candidate)).some(visible))continue;
          seen.add(e);const t=textOf(e);if(!t||!/[가-힣a-zA-Z0-9]/.test(t))continue;
          const lang=e.closest('[lang]')?.lang||'ko-KR';
          for(const text of split(t))result.push({text,el:e,original:t,lang});
        }
      }return result;
    }
    function resetMark(){active?.classList.remove('studio-ra-active');active=null}
    function status(t){$('status').textContent=t}
    function controls(){
      $('play').textContent=playing?'Ⅱ 일시정지':paused?'▶ 이어 읽기':'▶ 현재 노트 읽기';
      $('prev').disabled=!queue.length||at===0;$('next').disabled=!queue.length||at>=queue.length-1;$('stop').disabled=!playing&&!paused&&!previewing;
      $('progress').max=Math.max(1,queue.length);$('progress').value=queue.length?Math.min(at+1,queue.length):0;
    }
    function clearTimer(){if(timer)clearTimeout(timer);timer=0;currentUtterance=null}
    function cancel(){session++;playing=false;previewing=false;clearTimer();try{synth.cancel()}catch{}resetMark()}
    function fail(message){cancel();paused=queue.length>0;status(message);controls()}
    function selectedVoice(){return voices.find(x=>x.voiceURI===$('voice').value)}
    function permitted(){if(assessment()){status('시험·암기 모드에서는 음성 읽기를 중지합니다. 학습 모드로 전환하세요.');return false}if(voices.length&&!selectedVoice()){status('사용할 한국어 음성을 선택하세요.');return false}return true}
    function validItem(item){return !assessment()&&(!item?.el||(visible(item.el)&&textOf(item.el)===item.original))}
    function enqueue(u,id,complete){currentUtterance=u;u.onend=()=>{if(id!==session)return;clearTimer();complete()};u.onerror=e=>{if(id!==session)return;fail('음성 재생 오류: '+e.error+' · 다른 음성을 선택해 보세요.')};timer=setTimeout(()=>{if(id===session)fail('음성 응답이 지연되어 중지했습니다. 이어 읽기 또는 다른 음성을 선택하세요.')},Math.max(35000,Math.min(90000,u.text.length*750/prefs.rate)));try{synth.speak(u)}catch{fail('브라우저 음성 재생을 사용할 수 없습니다.')}}
    function stop(){cancel();paused=false;queue=[];at=0;$('sentence').textContent='재생할 본문을 선택하세요.';status('정지됨');controls()}
    function speak(){
      if(at>=queue.length){cancel();paused=false;status('읽기 완료');queue=[];at=0;controls();return}
      const item=queue[at];if(!validItem(item)){stop();status('노트가 변경되었습니다. 다시 재생하세요.');return}if(!permitted()){cancel();paused=true;controls();return}
      const id=++session;playing=true;paused=false;previewing=false;resetMark();
      if(item.el){active=item.el;active.classList.add('studio-ra-active');if(prefs.scroll)active.scrollIntoView({block:'center',behavior:'auto'})}
      $('sentence').textContent=item.text;status((at+1)+' / '+queue.length+' 문장');controls();
      const u=new SpeechSynthesisUtterance(item.text);u.lang=/^en(?:-|$)/i.test(item.lang||'')?'en-US':'ko-KR';u.rate=prefs.rate;u.pitch=1;
      const v=u.lang==='en-US'?synth.getVoices().find(x=>x.localService&&/^en(?:-|$)/i.test(x.lang)):selectedVoice();if(v)u.voice=v;
      enqueue(u,id,()=>{at++;speak()})
    }
    function start(items){cancel();paused=false;queue=items;at=0;if(!permitted()){queue=[];controls();return}if(!items.length){status('읽을 본문을 찾지 못했습니다. 텍스트를 선택해 읽어 보세요.');controls();return}speak()}
    function snap(){const sel=window.getSelection();if(!sel||sel.isCollapsed||!sel.rangeCount)return;const range=sel.getRangeAt(0),e=range.commonAncestorContainer.nodeType===1?range.commonAncestorContainer:range.commonAncestorContainer.parentElement;if(e&&visible(e)&&!host.contains(e)&&roots().some(root=>root.contains(e))){const t=clean(sel.toString());if(t)selection={range:range.cloneRange(),text:t,el:e}}}
    document.addEventListener('selectionchange',snap);
    document.addEventListener('pointerdown',e=>{if(!e.composedPath().includes(host))selection=null},true);
    shadow.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Escape'){panel.hidden=true;$('open').setAttribute('aria-expanded','false');$('open').focus()}});
    $('open').addEventListener('pointerdown',snap);
    $('open').onclick=()=>{panel.hidden=!panel.hidden;$('open').setAttribute('aria-expanded',String(!panel.hidden));if(!panel.hidden){refreshVoices();$('play').focus()}};
    $('close').onclick=()=>{panel.hidden=true;$('open').setAttribute('aria-expanded','false');$('open').focus()};
    $('play').onclick=()=>{if(playing){cancel();paused=true;status('일시정지 · 이어 읽으면 현재 문장부터 재생');controls()}else if(paused&&queue.length){speak()}else start(gather())};
    $('selected').addEventListener('pointerdown',snap);
    $('selected').onclick=()=>{snap();const sel=selection;selection=null;if(!sel||!visible(sel.el)||!sel.range.startContainer.isConnected||!sel.range.endContainer.isConnected||clean(sel.range.toString())!==sel.text||!roots().some(root=>root.contains(sel.el))){status('먼저 현재 본문에서 읽을 텍스트를 선택하세요.');return}start(split(sel.text).map(text=>({text,el:null})));};
    $('prev').onclick=()=>{if(at>0){cancel();at--;speak()}};
    $('next').onclick=()=>{if(at<queue.length-1){cancel();at++;speak()}};
    $('stop').onclick=stop;
    $('voice').onchange=()=>{prefs.voice=$('voice').value;save();if(playing){cancel();speak()}};
    $('rate').value=prefs.rate;$('speed').textContent=Number(prefs.rate).toFixed(2)+'×';
    $('rate').oninput=()=>{prefs.rate=Number($('rate').value);$('speed').textContent=prefs.rate.toFixed(2)+'×';save()};
    $('rate').onchange=()=>{if(playing){cancel();speak()}};
    $('scroll').checked=!!prefs.scroll;$('scroll').onchange=()=>{prefs.scroll=$('scroll').checked;save()};
    $('preview').onclick=()=>{if(!permitted())return;const hadQueue=queue.length>0;cancel();paused=hadQueue;previewing=true;const id=++session;const u=new SpeechSynthesisUtterance('안녕하세요. 지금부터 학습노트를 자연스러운 목소리로 읽어 드리겠습니다.');u.lang='ko-KR';u.rate=prefs.rate;const v=selectedVoice();if(v)u.voice=v;status('목소리 미리 듣는 중');controls();enqueue(u,id,()=>{previewing=false;status('미리 듣기 완료');controls()})};
    if(synth.addEventListener)synth.addEventListener('voiceschanged',refreshVoices);
    window.addEventListener('pagehide',stop);
    const checkCurrent=()=>{if((playing||paused)&&(!validItem(queue[at])||assessment())){stop();status('학습 화면이 변경되어 읽기를 중지했습니다.')}};
    document.addEventListener('click',e=>{if(!e.composedPath().includes(host)&&(playing||paused)&&e.target.closest?.('button,a,select'))setTimeout(()=>{if(queue[at]?.el)checkCurrent();else stop()},0)});
    document.addEventListener('change',e=>{if(!e.composedPath().includes(host)&&(playing||paused))setTimeout(checkCurrent,0)});
    if('MutationObserver' in window){const observer=new MutationObserver(records=>{if(!(playing||paused))return;if(records.some(r=>r.target!==active&&r.target!==host))checkCurrent()});observer.observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['hidden','class','style','open','aria-hidden','inert']})}
    window.addEventListener('hashchange',()=>{if(playing||paused)stop()});
    refreshVoices();controls();
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
