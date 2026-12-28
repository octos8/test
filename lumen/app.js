const paths={
 undo:'<path d="M9 5 3 11l6 6M3 11h11a6 6 0 0 1 6 6v2"/>',
 pages:'<path fill="none" stroke="currentColor" stroke-width="1.8" d="M12 6C9 4 5 4 2 5v14c3-1 7-1 10 1 3-2 7-2 10-1V5c-3-1-7-1-10 1v14"/>',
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
 state.previousEdition??=state.chats[featured]
 delete state.chats[featured]
}
if(state.chats[featured]&&!state.rescue){
 state.rescue=newRescue()
 state.rescue.time=state.chats[featured].time
}
function save(){try{localStorage.setItem('lumen.demo.v1',JSON.stringify(state))}catch{persist=false}}
function notify(msg){toast.textContent=msg;clearTimeout(timer);timer=setTimeout(()=>toast.textContent='',1800)}
let page=0,filter="전체",query="",current=0,scrollYBefore=0
const tabs=["홈","탐색","내 서재","웹소설"]
const bookIds=fantasy.map(s=>stories.indexOf(s))
function art(i,cl=''){
 if(stories[i].webnovel){
  return `<span aria-hidden="true" class="art cover fantasy ${cl}" style="${tileStyle(stories[i].column,4,4)}"></span>`
 }
 // Classic novels occupy the top row, then the original stories in library order.
 const cover=stories[i].column??(4+i)
 return `<span aria-hidden="true" class="art cover ${cl}" style="${tileStyle(cover,4,3)}"></span>`
}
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
 if(resetScroll){
  const hash=page===3?'#fantasy':''
  if(location.hash!==hash)history.replaceState({page},'',location.pathname+location.search+hash)
 }
 app.innerHTML=`<header><div class="frame head"><button class="logo" onclick="go(0)" aria-label="루멘 홈">${svg('logo')}Lumen</button>
 <nav>${[0,3,1,2].map(p=>`<button data-page="${p}" onclick="go(${p})" class="${page===p?'active':''}">${tabs[p]}</button>`).join('')}</nav>
 <div class="tools"><label class="search">${svg("search")}<input aria-label="작품 검색" type="search" placeholder="작품, 캐릭터 검색" oninput="searchFor(this.value)"></label>
 <button class="round" aria-label="내 대화" title="내 대화" onclick="go(2,'내 대화')">${svg("chat")}</button></div></div></header>
 <main class="frame" id="catalog"></main>`
 catalog();if(resetScroll)window.scrollTo(0,0)
}
function searchFor(v){
 query=v.trim().replace(/^#/,'').toLowerCase()
 if(query){
  if(page===3)history.replaceState({page:1},'',location.pathname+location.search)
  page=1;filter='전체'
 }
 document.querySelectorAll('nav button').forEach(b=>b.classList.toggle('active',page===Number(b.dataset.page)))
 catalog()
}
function card(i){
 const s=stories[i],log=state.chats[i]
 const subtitle=page===2&&i===featured&&state.rescue?(state.rescue.turns.length+'턴 · '+state.rescue.world.place):page===2&&log?progressLabel(i,log):s.tags.slice(s.webnovel?1:0,s.webnovel?3:2).map(tag=>'#'+tag).join('　')
 return `<article><button class="work" onclick="details(${i})"><span class="pic">${art(i)}</span>
 ${s.webnovel?`<span class="source">${s.tags[0]} · ${s.actor}</span>`:s.original?`<span class="source">${s.original}</span>`:''}<strong>${s.title}</strong>
 ${page===3?`<span class="synopsis">${s.hook}</span>`:`<span class="tags">${subtitle}</span>`}</button>${bookmark(i,'overlay')}</article>`
}
function shelf(){
 const heading=page===3
  ? `<div class="shelf-title"><h2>${svg('pages')}한국 판타지 웹소설</h2><p>인물에게 직접 말을 걸어 보세요. 결말 뒤에도 대화할 수 있어요.</p></div>`
  : `<div class="bar"><h2>${svg('pages')}한국 판타지 웹소설</h2><button class="subtle" onclick="go(3)">모아 보기${svg('right')}</button></div>`
 return heading+`<section class="books" aria-label="한국 판타지 웹소설">${bookIds.map(card).join('')}</section>`
}
const startLabel=i=>{
 if(i===featured)return state.rescue?.turns.length?'대화 이어가기':'스토리 시작'
 const log=state.chats[i]
 if(!log)return '스토리 시작'
 if(log.turn===lengthOf(i)){
  const info=conversationAt(i,log)
  if(info.open)return info.available.length||info.past.at(-1)?.kind?'외전 이어보기':'외전 다시 보기'
  return info.scene?'결말과 외전 보기':'결말 다시 보기'
 }
 if(log.turn===stories[i].steps.length&&!log.continued)return '1화 결말부터 이어보기'
 return episodeAt(i,log)+'화 이어보기'
}
function catalog(){
 const home=page===0,lib=page===2
 const filters=lib?['전체','내 대화','찜한 작품']:['전체','웹소설','헌터물','회귀물','로판','로맨스','판타지','미스터리','SF','무협']
 const footer=`<footer class="foot">Lumen　·　스토리챗　·　${persist?'진행 기록은 이 브라우저에만 저장돼요.':'저장이 차단되어 탭을 닫으면 기록이 사라져요.'}</footer>`
 if(page===3){
  document.querySelector('#catalog').innerHTML=shelf()+footer
  return
 }
 const logs=[...new Set([...Object.keys(state.chats).map(Number),...(state.rescue?[featured]:[])])].sort((a,b)=>(b===featured?state.rescue?.time:state.chats[b].time)-(a===featured?state.rescue?.time:state.chats[a].time))
 let list=home?[0,1,2,3,4,5,6]:lib?(filter==='내 대화'?logs:filter==='찜한 작품'?state.saved:[...new Set([...logs,...state.saved])]):[featured,...stories.map((_,i)=>i).filter(i=>i!==featured&&!stories[i].original)].filter(i=>{
  const s=stories[i];return (filter==='전체'||s.tags.includes(filter))&&[s.title,s.actor,s.hook,s.original,s.author,s.role,...(s.cast||[]).map(c=>c.role),...s.tags].join(' ').toLowerCase().includes(query)
 })
 document.querySelector('#catalog').innerHTML=`${home?`<section class="hero"><div class="hero-copy"><div class="eyebrow">${svg('spark')}헌터물 · 자유 진행</div>
 <h1>F급인 내 소환수는 <em>S급</em></h1><p>게이트가 열린 지하철역에 승객 세 명이 갇혔다.<br>내 소환에 S급 빙결의 여왕이 응답했다.</p>
 <div class="actions"><button class="primary" onclick="details(${featured})">${svg('chat')}${startLabel(featured)}</button>${bookmark(featured)}</div></div></section>${shelf()}`:''}
 <div class="bar"><h2>${home?svg('spark')+'추천 스토리':lib?'내 서재':query?'검색 결과 '+list.length+'개':'스토리 탐색'}</h2>
 ${home?`<button class="subtle" onclick="go(1)">전체 보기${svg('right')}</button>`:''}</div>
 ${home?'':`<div class="pills">${filters.map(t=>`<button class="${filter===t?'active':''}" onclick="filter='${t}';catalog()">${t}</button>`).join('')}</div>`}
 ${list.length?`<section class="grid">${list.map(card).join('')}</section>`:`<div class="empty">${lib?'여기에 모아 둔 작품이 아직 없어요.':'검색 조건에 맞는 작품이 없어요.'}<br><button class="secondary" onclick="go(1)">모든 작품 보기</button></div>`}
 ${footer}`
}
function details(i){
 if(i===featured){rescueDetails();return}
 const s=stories[i]
 modal.innerHTML=`<div class="banner ${s.cast?'together':''}">${art(i)}<button aria-label="닫기" class="round close" onclick="modal.close()">${svg('x')}</button></div>
 <div class="sheet">${s.tags.map(t=>`<span class="tag">#${t}</span>`).join('')}<h2>${s.title}</h2><p>${s.hook}</p>
 <div class="details">${s.original?`<div class="byline"><span>원작</span>${s.author} 《${s.original}》 (${s.year})</div>`:''}<div><span>나의 역할</span>${s.role}</div>${s.cast?s.cast.map(c=>`<div class="cast">${portrait(c)} ${c.name} · ${c.age}세 · S급 ${c.role}</div>`).join(''):`<div><span>상대 인물</span>${s.actor} · ${s.job}</div>`}<div><span>작품 분량</span>${seasons[i]?'4화 + 외전 · 자유 대화':'선택 '+lengthOf(i)+'회'} · 결말 3개</div></div><p class="guide">마음대로 말하고 행동해 보세요. “다음”이라고 보내면 이야기가 한 장면 더 이어져요.</p>${chapterInfo(i)}${album(i)}
 <div class="actions"><button class="primary" onclick="start(${i})">${svg('chat')}${startLabel(i)}</button>${bookmark(i)}</div></div>`
 modal.setAttribute('aria-label',s.title);modal.showModal()
}
modal.onclick=e=>{if(e.target===modal){const r=modal.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)modal.close()}}
function start(i){
 current=i;scrollYBefore=window.scrollY;modal.close();toast.textContent=''
 if(i===featured){
  if(!state.rescue)fresh()
 }else if(!state.chats[i])fresh()
 history.pushState({chat:i,page},'','#story-'+i)
 renderChat()
 if(i===featured)return
 const info=conversationAt(i,state.chats[i])
 if(info.extra&&info.open&&!info.available.length&&info.past.at(-1)?.index!=null)readFrom(5)
}
function fresh(){if(current===featured){state.rescue=newRescue();state.rescue.time=Date.now();save();return}state.chats[current]={version:stories[current].version,turn:0,history:[],time:Date.now()};save()}
function leave(){
 if(history.state?.chat!=null)history.back();else go(2)
}
window.onpopstate=e=>{
 if(aiLinked()){openAi(false);return}
 if(modal.open)modal.close()
 if(e.state?.chat!=null&&(state.chats[e.state.chat]||e.state.chat===featured&&state.rescue)){current=e.state.chat;renderChat();return}
 if(isShelfLink()||linkedBook()){
  openShelfLink()
  return
 }
 const old=query,tab=filter;go(page,tab,false)
 if(old){document.querySelector('input').value=old;query=old;catalog()}
 window.scrollTo(0,scrollYBefore)
}
function restart(){
 modal.setAttribute('aria-label','처음부터 다시 시작')
 modal.innerHTML='<div class="sheet" style="padding-top:22px"><h2>처음부터 다시 시작할까요?</h2><p>현재 대화는 지워져요. 수집한 최종 결말은 남아요.</p><div class="actions"><button class="secondary" onclick="modal.close()">취소</button><button class="primary" onclick="modal.close();fresh();renderChat()">다시 시작</button></div></div>'
 modal.showModal()
}
function rewind(confirmed=false,changePlot=false){
 if(current===featured){
  const session=state.rescue
  const last=session.turns.pop()
  if(!last)return
  session.world=last.before
  session.time=Date.now()
  save()
  renderRescue()
  return
 }
 const entry=state.chats[current]
 const info=conversationAt(current,entry)
 if(info.past.length&&!changePlot){
  info.past.pop()
  if(!info.extra)delete entry.focus
  refreshDialogue()
  return
 }
 if((info.extra&&(info.lines.length||entry.coda?.length)||info.pause&&entry.interlude?.length)&&!confirmed){
  modal.setAttribute('aria-label','결말 선택으로 돌아가기')
  modal.innerHTML='<div class="sheet toc"><h2>결말을 바꿀까요?</h2><p>이 결말 뒤에 나눈 대화는 지워져요. 수집한 결말은 그대로 남아요.</p><div class="actions"><button class="secondary" onclick="modal.close()">취소</button><button class="primary" onclick="modal.close();rewind(true,true)">선택 바꾸기</button></div></div>'
  modal.showModal()
  return
 }
 if(entry.talks)delete entry.talks[entry.turn]
 if(info.extra)delete entry.coda
 if(entry.turn===stories[current].steps.length&&entry.continued&&entry.interlude?.length){
  delete entry.continued
  refreshDialogue()
  return
 }
 if(info.pause)delete entry.interlude
 delete entry.extraOpen
 delete entry.focus
 const log=state.chats[current]
 if(!log.turn)return
 log.history.pop()
 log.turn--
 log.focus=log.turn
 if(log.turn<stories[current].steps.length){
  delete log.end
  delete log.continued
 }
 log.time=Date.now()
 save()
 renderChat()
}
function choicesAt(s,t){
 if(t>=s.steps.length)return seasonChoices(current,state.chats[current])
 if(s.unlock)return bookOptions(s,state.chats[current].history)
 if(s.finale && t===s.steps.length-1)return s.finale
 const [a,b,patternA,patternB]=s.steps[t]
 return [[a,patternA],[b,patternB]]
}
function portrait(c){return `<i class="art face" aria-hidden="true" style="${tileStyle(3+summoner.cast.indexOf(c),3,3)}"></i>`}
function sendLine(form){
 const raw=form.elements.line.value
 if(!raw.trim())return
 if(current===featured)sendRescue(raw)
 else respond(-1,raw)
 const input=document.querySelector('#line')
 input?.focus({preventScroll:true})
}
function respond(choice,raw=''){
 const log=state.chats[current],s=stories[current],t=log.turn
 const info=conversationAt(current,log)
 const plot=info.extra||info.pause?[]:choicesAt(s,t)
 let options=info.active?talkOptions(info):plot
 let auto=false
 if(choice<0){
  raw=raw.trim().slice(0,250)
  if(!raw)return
  const next=continueRequest(raw)
  if(next&&info.pause){startNext();return}
  if((next||/^외전(시작|보자|읽기|읽자|갈래)?$/.test(folded(raw)))&&info.extra&&!info.open&&info.scene){
   switchMode()
   return
  }
  const match=next&&plot.length?{topic:false,choice:0,auto:true}:
   next&&info.extra&&info.active?{topic:true,choice:0}:scriptedMatch(current,log,raw,info,plot)
  if(!match){
   const line=answerFor(current,log,raw,plot)
   if(info.pause)(log.interlude??=[]).push(line)
   else if(info.extra&&!info.open)(log.coda??=[]).push(line)
   else{
    log.talks??={}
    const lines=log.talks[t]??=[]
    lines.push(line)
   }
   refreshDialogue()
   return
  }
  auto=!!match.auto
  info.active=match.topic
  options=match.topic?talkOptions(info):plot
  choice=match.choice
 }
 if(!options[choice])return
 if(info.active){
  rememberLine(log,options[choice][2],raw||options[choice][0])
  refreshDialogue()
  return
 }
 delete log.focus
 log.history.push({user:raw||options[choice][0],choice,...(auto?{action:options[choice][0]}:{})})
 log.turn++
 if(seasons[current]&&log.turn===lengthOf(current))collectEnding(current,choice)
 if(log.turn===s.steps.length)log.end=s.ending?s.ending(log.history):choice
 log.time=Date.now();save();renderChat()
}
function statusLine(s,history){
 if(!s.status)return ''
 const {mana,summoned,safe}=s.status(history)
 return `<div class="hud" aria-live="polite"><span>F급 소환사</span><span>마력 ${mana}/1</span><span>소환 ${summoned}/3</span><span>구조 ${safe?3:0}/3</span></div>`
}
function renderChat(){
 if(current===featured){renderRescue();return}
 const s=stories[current],log=state.chats[current],t=log.turn
 const arc=seasons[current],total=lengthOf(current),done=t===total
 const pause=arc&&t===s.steps.length&&!log.continued
 const offset=t-s.steps.length
 const nextChapter=arc&&log.continued&&!done&&offset%4===0
 const info=conversationAt(current,log)
 const atBreak=(done||pause)&&!info.active
 const chapterNo=episodeAt(current,log)
 const counter=info.extra&&info.open?'외전 · 못다 한 이야기':arc?chapterNo+'화 · '+[arc.title,...arc.chapters.map(c=>c.name)][chapterNo-1]:s.actor+' · '+t+'/'+total
 const book=!!s.unlock
 const say=(text,speaker=0,frame=null)=>{
  const person=s.cast?.[speaker]
  const name=person?`<div class="speaker">${portrait(person)}${person.name} · ${person.role}</div>`:book?`<div class="speaker">${art(current,'avatar')}${s.actor}</div>`:`<small>${s.actor}</small>`
  return name+sceneMarkup(frame)+`<div class="bubble">${text}</div>`
 }
 app.innerHTML=`<div class="chat ${arc?'episodes':''} ${book?'novel':''}"><div class="head row"><button class="round" aria-label="뒤로" onclick="leave()">${svg('back')}</button>
 <div class="identity">${art(current,'avatar')}<div><b>${s.title}</b>${arc?`<button class="contents" aria-label="회차 목차" onclick="contents()">${counter}${svg('right')}</button>`:`<small>${counter}</small>`}</div></div>
 ${(!done&&!pause)||info.past.length?`<button class="round" aria-label="이전 선택 취소" title="이전 선택 취소" onclick="rewind()" ${t||info.past.length?'':'disabled'}>${svg('undo')}</button>`:''}
 <button class="round" aria-label="처음부터" onclick="restart()">${svg('reset')}</button></div>
 ${log.continued?'':statusLine(s,log.history)}<section class="messages" aria-label="대화 내용">${s.cast||book?'':`<div class="banner scene">${art(current)}</div>`}<div class="narrative">${s.opening}</div><div class="beat">${say(s.first,0,chatScene(current,0))}</div>
 ${log.history.map(({user,choice,action},j)=>{
   const mine=playedLines(current,log,j,say)+`<div class="bubble mine">${escapeHTML(user)}</div>`+
    (action?`<p class="narrative">${escapeHTML(action)}</p>`:'')
   if(j>=s.steps.length)return seasonTurn(current,log,j,mine,say)
   const answer=book?bookOptions(s,log.history.slice(0,j))[choice][2]:null
   if(j===s.steps.length-1){
    const ending=log.end
    const text=answer??(s.outcomes?s.outcomes[ending]:s.steps[j][4+choice])
    const hint=book&&!log.continued&&ending!==2?`<p class="secret-tip">숨은 결말 힌트 · ${s.hint}</p>`:''
    return mine+`<div class="ending"><small>${arc?'1화 · ':''}${book&&ending===2?'숨은 ':''}결말 ${ending+1} / ${s.ends.length}</small><h2>${s.ends[ending]}</h2>${sceneMarkup(chatScene(current,j+1,ending))}<p class="narrative">${text}</p>${hint}</div>`+freeLines(log.interlude,say)
   }
   if(book)return mine+'<div class="beat">'+say(answer,0,chatScene(current,j+1,choice))+'</div>'
   if(s.scene){
    const beat=s.scene(log.history.slice(0,j+1))
    const {speaker,enter,event}=beat
    const line=j===0&&choice===0&&!action?firstSummonLine(user,beat.line):beat.line
    return mine+'<div class="beat">'+(enter?`<div class="summon">${enter}</div>`:'')+say(line,speaker,chatScene(current,j+1,choice,speaker))+`<div class="narrative event">${event}</div></div>`
   }
   const reply=s.steps[j][4+choice]

   return mine+'<div class="beat">'+say(reply+'\n'+s.next[j],0,chatScene(current,j+1,choice))+'</div>'
 }).join('')}${nextChapter?chapterStart(current,log,t):''}${playedLines(current,log,t,say)}</section>
 <section class="chatfoot">${atBreak?finishedButtons(log,info,pause):
 `<div id="suggestions" hidden>${promptHeader(info)}
 <div class="options ${info.active?'topics':''}">${(info.active?talkOptions(info):choicesAt(s,t)).map(([str],k)=>{
   const bonus=!info.active&&k===2&&(book||offset>=0)
   return `<button class="${bonus?'gold':''}" onclick="respond(${k})">${bonus?svg('spark'):''}${str}</button>`
 }).join('')}</div></div>`}
 <form class="composer" onsubmit="event.preventDefault();sendLine(this)">
 ${atBreak?'':`<button type="button" class="suggest" aria-controls="suggestions" aria-expanded="false" aria-label="대사 추천" title="대사 추천" onclick="toggleSuggestions()">${svg('spark')}<span>추천</span></button>`}
 <input id="line" name="line" aria-label="내 대사" maxlength="250" autocomplete="off" enterkeyhint="send" placeholder="말이나 행동을 입력하세요"><button class="round" aria-label="보내기">${svg('send')}</button></form></section></div>`
 const area=document.querySelector('.messages')
 if(info.extra&&info.open&&!info.past.length){
  area.scrollTop=area.scrollHeight
 }else if(nextChapter&&offset===0&&!info.past.length){
  const heading=area.querySelector('.chapter:last-child')
  area.scrollTop=heading.getBoundingClientRect().top-area.getBoundingClientRect().top-10
 }else if(t||info.past.length){
  const mine=Array.from(area.querySelectorAll('.mine')).at(-1)
  const top=mine.getBoundingClientRect().top-area.getBoundingClientRect().top
  area.scrollTop=info.past.length?area.scrollHeight:Math.min(area.scrollHeight-area.clientHeight,top+mine.offsetHeight+4)
 }
}
if(aiLinked())openAi(false)
else if(history.state?.chat!=null&&(state.chats[history.state.chat]||history.state.chat===featured&&state.rescue)){
 current=history.state.chat
 page=history.state.page??0
 renderChat()
}else if(location.hash)openShelfLink()
else go(0)

function linkedBook(){
 if(location.hash==='#summoner')return summoner
 return stories.find(s=>s.slug&&location.hash==='#'+s.slug)
}
function isShelfLink(){
 return location.hash==='#fantasy'||location.hash==='#classics'
}
function openShelfLink(){
 const direct=linkedBook()
 go(direct===summoner?0:direct||isShelfLink()?3:0)
 if(direct)details(stories.indexOf(direct))
}
document.addEventListener('keydown',event=>{
 if(event.key==='Escape'&&document.querySelector('#suggestions:not([hidden])')){
  toggleSuggestions(false)
  document.querySelector('.suggest')?.focus()
 }
})

function rescuePortrait(index){
 if(index<3)return portrait(summoner.cast[index])
 return `<i class="art face reserve-face" aria-hidden="true" style="${tileStyle(index-3,2,2)}"></i>`
}

function openSummonRoster(){
 const fromDetails=modal.open
 modal.innerHTML=`<div class="sheet toc"><h2>S급 소환수 ${rescueRoster.length}명</h2>
 <button class="round close" type="button" aria-label="${fromDetails?'작품 소개로 돌아가기':'닫기'}" onclick="modal.close()${fromDetails?';rescueDetails()':''}">${svg(fromDetails?'back':'x')}</button>
 <p>이름을 불러 소환을 요청해 보세요.</p>
 <div class="summon-roster">${rescueRoster.map((person,index)=>`<article>${rescuePortrait(index)}<div><b>${person.name}</b> · ${person.role}<small>${person.ability}</small></div></article>`).join('')}</div></div>`
 modal.setAttribute('aria-label','소환수 명단')
 if(!modal.open)modal.showModal()
}
function summonRosterButton(label='소환 명단'){
 return `<button type="button" class="subtle roster-trigger" onclick="openSummonRoster()">${label}</button>`
}

function rescueDetails(){
 modal.innerHTML=`<div class="banner together">${art(featured)}<button aria-label="닫기" class="round close" onclick="modal.close()">${svg('x')}</button></div>
 <div class="sheet"><span class="tag">#헌터물</span><span class="tag">#자유진행</span><h2>${summoner.title}</h2>
 <p>${rescueHook}</p><div class="details"><div><span>내 역할</span>마력이 1인 F급 소환사</div><div><span>첫 목표</span>청운역에서 갇힌 승객 세 명 구조</div>
 <div><span>소환 가능</span>${summonRosterButton('S급 소환수 '+rescueRoster.length+'명 보기')}</div></div>
 <div class="actions"><button class="primary" onclick="start(${featured})">${svg('chat')}${startLabel(featured)}</button>${bookmark(featured)}</div>${aiEntry()}</div>`
 modal.setAttribute('aria-label',summoner.title)
 modal.showModal()
}
function sendRescue(raw){
 const user=raw.trim().slice(0,250)
 if(!user)return
 const session=state.rescue
 const before=session.world
 const {world,lines}=rescueTurn(before,user)
 session.world=world
 session.turns.push({user,lines,before})
 session.time=Date.now()
 save()
 renderRescue()
}
function renderRescue(){
 const session=state.rescue
 const world=session.world
 const incident=rescueMissions[world.mission%rescueMissions.length]
 const bubble=(line,who,artFrame)=>{
  const person=typeof who==='number'?rescueRoster[who]:null
  if(typeof who==='string')return `<div class="speaker npc-speaker">${escapeHTML(who)}</div><div class="bubble">${escapeHTML(line)}</div>`
  if(!person)return `${sceneMarkup(artFrame)}<p class="narrative event">${escapeHTML(line)}</p>`
  return `<div class="speaker">${rescuePortrait(who)}${person.name} · ${person.role}</div>${sceneMarkup(artFrame)}<div class="bubble">${escapeHTML(line)}</div>`
 }
 const transcript=session.turns.map(({user,lines})=>
  `<div class="rescue-turn"><div class="bubble mine">${escapeHTML(user)}</div>${lines.map(({line,who,art})=>bubble(line,who,art)).join('')}</div>`
 ).join('')
 const status=[world.mission===0&&world.place==='승강장'?'청운역 승강장':world.place,'구조 '+world.saved.length+'/'+incident.count,world.sealed?'게이트 폐쇄':'게이트 개방']
 if(world.threatStopped&&!world.sealed)status.push('마수 제압')
 if(world.route)status.push('대피로 확보')
 if(world.treated)status.push('응급처치 완료')
 app.innerHTML=`<div class="chat rescue"><div class="head row"><button class="round" aria-label="뒤로" onclick="leave()">${svg('back')}</button>
 <div class="identity">${art(featured,'avatar')}<div><b>${summoner.title}</b><small>${session.turns.length?`${session.turns.length}턴 · `:""}${incident.place}</small></div></div>
 <button class="round" aria-label="마지막 턴 되돌리기" title="마지막 턴 되돌리기" onclick="rewind()" ${session.turns.length?'':'disabled'}>${svg('undo')}</button>
 <button class="round" aria-label="처음부터" onclick="restart()">${svg('reset')}</button></div>
 <div class="hud" aria-label="현장 상황">${status.map(label=>`<span>${label}</span>`).join('')}${summonRosterButton()}</div>
 <section class="messages" role="log" aria-label="대화 내용"><div class="narrative rescue-intro">${rescueIntro}</div>${bubble(rescueFirst,0,['cast',0])}${transcript}</section>
 <section class="chatfoot">${aiAvailable()?'<div class="mode-strip"><span>무료 스토리 모드</span><button type="button" class="subtle" onclick="openAi()">AI 답변 모드 열기</button></div>':''}<form class="composer" onsubmit="event.preventDefault();sendLine(this)"><input id="line" name="line" aria-label="내 대사나 행동" maxlength="250" autocomplete="off" enterkeyhint="send" placeholder="대사나 행동을 입력하세요"><button class="round" aria-label="보내기">${svg('send')}</button></form></section></div>`
 const area=app.querySelector('.messages')
 if(session.turns.length){
  const last=area.querySelector('.rescue-turn:last-child')
  area.scrollTop=Math.min(last.offsetTop,area.scrollHeight-area.clientHeight)
 }
}
