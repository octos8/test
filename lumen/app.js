const paths={
 expand:'<path d="M14 4h6v6M20 4l-6 6M10 20H4v-6m0 6 6-6"/>',
 search:'<circle cx="10.5" cy="10.5" r="7.4"/><path d="m16 16 5 5"/>',
 book:'<path d="M6 3h12a1 1 0 0 1 1 1v17l-7-4.5L5 21V4a1 1 0 0 1 1-1Z"/>',
 chat:'<path d="M12 3C6 3 2 6.9 2 11.8c0 2.5 1.1 4.6 3.2 6.2l-.6 3.4 4.3-1.5q1.4.4 3.1.4c5.8 0 10-3.8 10-8.5S18 3 12 3Z"/><path d="M8 11.9h.1m3.9 0h.1m3.9 0h.1" stroke-width="2.7"/>',
 spark:'<path d="M9.5 3Q11 11 18 13Q11 14.5 9.5 23Q8 14.5 1 13Q8 11 9.5 3M19 0Q19.8 5 24 5.7Q19.8 6.5 19 11Q18 6.5 14 5.7Q18 5 19 0"/>',
 right:'<path d="m9 5 7 7-7 7"/>',back:'<path d="m15 5-7 7 7 7"/>',x:'<path d="M5 5l14 14M5 19 19 5"/>',
 send:'<path d="M12 20V4m-7 7 7-7 7 7"/>',reset:'<path d="M3 5v6h6M3 11a9 9 0 1 1 2 7"/>',
 logo:'<path fill="#ad80ff" d="M11 1C4 1 0 6.2 0 12c0 2.9 1 5 3.1 7L2 23.5 8 22c7 1.7 14-3.1 14-10C22 6 17 1 11 1Z"/><path fill="#141219" d="M11 4Q12 10.4 18 11.4Q12 12.7 11 19Q9.7 13 4 11.4Q10 10.4 11 4"/>'
}
const svg=k=>`<svg viewBox="0 0 24 24" aria-hidden="true">${paths[k]}</svg>`
const app=document.querySelector('#app'),modal=document.querySelector('#modal'),toast=document.querySelector('#toast')
const escapeHTML=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
let state={saved:[],chats:{}},persist=true,timer
try{const data=localStorage.getItem('lumen.demo.v1');if(data)state=JSON.parse(data)}catch{persist=false}
// Preserve the old edition without interpreting its choices as this story.
if(state.chats[featured] && state.chats[featured].version!==summoner.version){
 state.previousEdition=state.chats[featured]
 delete state.chats[featured]
}
function save(){try{localStorage.setItem('lumen.demo.v1',JSON.stringify(state))}catch{persist=false}}
function notify(msg){toast.textContent=msg;clearTimeout(timer);timer=setTimeout(()=>toast.textContent='',1800)}
let page=0,filter="전체",query="",current=0,scrollYBefore=0
const tabs=["홈","탐색","내 서재"]
const art=(i,cl='')=>`<span aria-hidden="true" class="art ${cl} ${i===featured?'heroines':i?'':'train'}" style="--x:${[0,.48,50,99.52][(i-1)%3+1]}%;--y:${i>3?99.5:50.5}%;--face:${i>3?'calc(74% - .53 * var(--bh))':'calc(41% - .21 * var(--bh))'}"></span>`
function bookmark(i,cl='round'){
 const on=state.saved.includes(i)
 return `<button class="${cl} ${on?'saved':''}" aria-label="${stories[i].title} 찜${on?' 해제':'하기'}" aria-pressed="${on}" onclick="toggle(${i},this)">${svg('book')}</button>`
}
function toggle(i,el){
 const on=state.saved.includes(i)
 state.saved=on?state.saved.filter(v=>v!==i):[i,...state.saved];save()
 if(modal.open)el.outerHTML=bookmark(i)
 catalog()
 if(!modal.open)notify(on?'찜을 해제했어요':'내 서재에 담았어요')
}
function go(p,tab='전체',resetScroll=true){
 if(modal.open)modal.close()
 page=p;filter=tab;query=''
 app.innerHTML=`<header><div class="frame head"><button class="logo" onclick="go(0)" aria-label="루멘 홈">${svg('logo')}Lumen</button>
 <nav>${tabs.map((t,i)=>`<button onclick="go(${i})" class="${page===i?'active':''}">${t}</button>`).join('')}</nav>
 <div class="tools"><label class="search">${svg("search")}<input aria-label="작품 검색" type="search" placeholder="작품, 캐릭터 검색" oninput="searchFor(this.value)"></label>
 <button class="round" aria-label="내 대화" title="내 대화" onclick="go(2,'내 대화')">${svg("chat")}</button></div></div></header>
 <main class="frame" id="catalog"></main>`
 catalog();if(resetScroll)window.scrollTo(0,0)
}
function searchFor(v){
 query=v.trim().replace(/^#/,'').toLowerCase()
 if(query){page=1;filter='전체'}
 document.querySelectorAll('nav button').forEach((b,i)=>b.classList.toggle('active',page===i))
 catalog()
}
function card(i){
 const s=stories[i],log=state.chats[i]
 return `<article><button class="work" onclick="details(${i})"><span class="pic">${art(i)}</span><strong>${s.title}</strong>
 <span class="tags">${page===2&&log?(log.turn===s.steps.length?'결말 · '+s.ends[log.end]:'진행 중 · '+log.turn+'/'+s.steps.length) :s.tags.slice(0,2).map(tag=>'#'+tag).join('　')}</span></button>${bookmark(i,'overlay')}</article>`
}
const startLabel=i=>state.chats[i]?(state.chats[i].turn===stories[i].steps.length?'결말 다시 보기':'이어서 대화하기'):'스토리 시작'
function catalog(){
 const home=page===0,lib=page===2
 const filters=lib?['전체','내 대화','찜한 작품']:['전체','헌터물','로맨스','판타지','미스터리','SF','무협']
 const logs=Object.keys(state.chats).map(Number).sort((a,b)=>state.chats[b].time-state.chats[a].time)
 let list=home?[0,1,2,3,4,5,6]:lib?(filter==='내 대화'?logs:filter==='찜한 작품'?state.saved:[...new Set([...logs,...state.saved])]):[featured,...stories.map((_,i)=>i).filter(i=>i!==featured)].filter(i=>{
  const s=stories[i];return (filter==='전체'||s.tags.includes(filter))&&[s.title,s.actor,s.hook,...(s.cast||[]).map(c=>c.role),...s.tags].join(' ').toLowerCase().includes(query)
 })
 document.querySelector('#catalog').innerHTML=`${home?`<section class="hero"><div><div class="eyebrow">${svg('spark')}신작 공개 · 헌터물</div>
 <h1>F급인 내 소환수는 <em>S급</em></h1><p>슬라임을 불렀는데 여왕님이 나왔다.<br>내 소환진에선 왜 S급 미녀만 나오는 거지?</p>
 <div class="actions"><button class="primary" onclick="details(${featured})">${svg('chat')}${startLabel(featured)}</button>${bookmark(featured)}</div></div></section>`:''}
 <div class="bar"><h2>${home?svg('spark')+'추천 스토리':lib?'내 서재':query?'검색 결과 '+list.length+'개':'스토리 탐색'}</h2>
 ${home?`<button class="subtle" onclick="go(1)">전체 보기${svg('right')}</button>`:''}</div>
 ${home?'':`<div class="pills">${filters.map(t=>`<button class="${filter===t?'active':''}" onclick="filter='${t}';catalog()">${t}</button>`).join('')}</div>`}
 ${list.length?`<section class="grid">${list.map(card).join('')}</section>`:`<div class="empty">${lib?'여기에 모아 둔 작품이 아직 없어요.':'검색 조건에 맞는 작품이 없어요.'}<br><button class="secondary" onclick="go(1)">모든 작품 보기</button></div>`}
 <footer class="foot">Lumen　·　스토리챗 체험판　·　${persist?'진행 기록은 이 브라우저에만 저장돼요.':'저장이 차단되어 탭을 닫으면 기록이 사라져요.'}</footer>`
}
function details(i){
 const s=stories[i]
 modal.innerHTML=`<div class="banner">${art(i)}<button aria-label="닫기" class="round close" onclick="modal.close()">${svg('x')}</button></div>
 <div class="sheet">${s.tags.map(t=>`<span class="tag">#${t}</span>`).join('')}<h2>${s.title}</h2><p>${s.hook}</p>
 <div class="details"><div><span>나의 역할</span>${s.role}</div>${s.cast?s.cast.map(c=>`<div class="cast">${portrait(c)} ${c.name} · ${c.age}세 · S급 ${c.role}</div>`).join(''):`<div><span>상대 인물</span>${s.actor} · ${s.job}</div>`}<div><span>체험 분량</span>선택 ${s.steps.length}회 · 결말 ${s.ends.length}개</div></div>
 <div class="actions"><button class="primary" onclick="start(${i})">${svg('chat')}${startLabel(i)}</button>${bookmark(i)}</div></div>`
 modal.setAttribute('aria-label',s.title);modal.showModal()
}
modal.onclick=e=>{if(e.target===modal){const r=modal.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)modal.close()}}
function start(i){
 current=i;scrollYBefore=window.scrollY;modal.close();toast.textContent=''
 if(!state.chats[i])fresh()
 history.pushState({chat:i},'','#story-'+i)
 renderChat()
}
function fresh(){state.chats[current]={version:stories[current].version,turn:0,history:[],time:Date.now()};save()}
function leave(){
 if(history.state?.chat!=null)history.back();else go(2)
}
window.onpopstate=e=>{
 if(modal.open)modal.close()
 if(e.state?.chat!=null&&state.chats[e.state.chat]){current=e.state.chat;renderChat();return}
 const old=query,tab=filter;go(page,tab,false)
 if(old){document.querySelector('input').value=old;query=old;catalog()}
 window.scrollTo(0,scrollYBefore)
}
function restart(){
 modal.setAttribute('aria-label','처음부터 다시 시작')
 modal.innerHTML='<div class="sheet" style="padding-top:22px"><h2>처음부터 다시 시작할까요?</h2><p>이 작품의 기존 대화와 결말은 지워져요.</p><div class="actions"><button class="secondary" onclick="modal.close()">취소</button><button class="primary" onclick="modal.close();fresh();renderChat()">다시 시작</button></div></div>'
 modal.showModal()
}
function choicesAt(s,t){
 if(s.finale && t===s.steps.length-1)return s.finale
 const [a,b,patternA,patternB]=s.steps[t]
 return [[a,patternA],[b,patternB]]
}
function portrait(c){return `<i class="art heroines face ${c.portrait}" aria-hidden="true"></i>`}
function respond(choice,raw=''){
 const log=state.chats[current],s=stories[current],t=log.turn,step=s.steps[t]
 if(!step)return
 if(choice<0){
  raw=raw.trim();if(!raw)return
  const matches=choicesAt(s,t).flatMap(([label,pattern],k)=>label===raw||pattern.test(raw)?[k]:[])
  if(matches.length!==1){
   document.querySelector('#hint').textContent='어느 선택지에 가까운가요? 아래에서 선택하면 작성한 대사로 진행해요.'
   document.querySelector('#hint').dataset.pending='1';return
  }
  choice=matches[0]
 }else if(document.querySelector('#hint').dataset.pending){
  raw=document.querySelector('#line').value.trim()
 }
 log.history.push({user:raw||step[choice],choice})
 log.turn++
 if(log.turn===s.steps.length)log.end=s.ending?s.ending(log.history):choice
 log.time=Date.now();save();renderChat()
}
function statusLine(s,history){
 if(!s.status)return ''
 const {mana,summoned,safe}=s.status(history)
 return `<div class="hud" aria-live="polite"><span>F급 소환사</span><span>마력 ${mana}/1</span><span>소환 ${summoned}/3</span><span>구조 ${safe?3:0}/3</span></div>`
}
function renderChat(){
 const s=stories[current],log=state.chats[current],t=log.turn,done=t===s.steps.length
 const say=(text,speaker=0,frame=null)=>{
  const person=s.cast?.[speaker]
  const name=person?`<div class="speaker">${portrait(person)}${person.name} · ${person.role}</div>`:`<small>${s.actor}</small>`
  return name+sceneMarkup(frame)+`<div class="bubble">${text}</div>`
 }
 app.innerHTML=`<div class="chat"><div class="head row"><button class="round" aria-label="뒤로" onclick="leave()">${svg('back')}</button>
 <div class="identity">${art(current,'avatar')}<div><b>${s.title}</b><small>${s.actor} · ${t}/${s.steps.length}</small></div></div>
 <button class="round" aria-label="처음부터" onclick="restart()">${svg('reset')}</button></div>
 ${statusLine(s,log.history)}<section class="messages" aria-label="대화 내용">${s.cast?'':`<div class="banner scene">${art(current)}</div>`}<div class="narrative">${s.opening}</div>${say(s.first,0,chatScene(current,0))}
 ${log.history.map(({user,choice},j)=>{
   const mine=`<div class="bubble mine">${escapeHTML(user)}</div>`
   if(j===s.steps.length-1){
    const ending=log.end
    const text=s.outcomes?s.outcomes[ending]:s.steps[j][4+choice]
    return mine+`<div class="ending"><small>결말 ${ending+1} / ${s.ends.length}</small><h2>${s.ends[ending]}</h2>${sceneMarkup(chatScene(current,j+1,ending))}<p class="narrative">${text}</p></div>`
   }
   if(s.scene){
    const {speaker,enter,line,event}=s.scene(log.history.slice(0,j+1))
    return mine+(enter?`<div class="summon">${enter}</div>`:'')+say(line,speaker,chatScene(current,j+1,choice,speaker))+`<div class="narrative event">${event}</div>`
   }
   const reply=s.steps[j][4+choice]

   return mine+say(reply+'\n'+s.next[j],0,chatScene(current,j+1,choice))
 }).join('')}</section>
 <section class="chatfoot">${done?`<div class="row center" style="gap:10px"><button class="secondary" onclick="leave()">돌아가기</button><button class="primary" onclick="restart()">다른 결말 보기</button></div>`:
 `<small id="hint">키워드 기반 체험판 · 선택지를 누르거나 직접 대사를 입력하세요.</small>
 <div class="options">${choicesAt(s,t).map(([str],k)=>`<button onclick="respond(${k})">${str}</button>`).join('')}</div>
 <form class="composer" onsubmit="event.preventDefault();respond(-1,this.elements.line.value)">
 <input id="line" name="line" aria-label="내 대사" maxlength="250" autocomplete="off" placeholder="대사 또는 행동 입력"><button class="round" aria-label="보내기">${svg('send')}</button></form>`}</section></div>`
 const area=document.querySelector('.messages')
 if(t){
  const mine=area.querySelectorAll('.mine')[t-1]
  const top=mine.getBoundingClientRect().top-area.getBoundingClientRect().top
  area.scrollTop=Math.min(area.scrollHeight-area.clientHeight,top+mine.offsetHeight+4)
 }
}
if(history.state?.chat!=null&&state.chats[history.state.chat]){current=history.state.chat;renderChat()}else go(0)
