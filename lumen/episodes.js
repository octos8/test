function startNext(){
 const log=state.chats[current]
 log.continued=true
 log.time=Date.now()
 save()
 renderChat()
}
function chapterInfo(id){
 const season=seasons[id]
 if(!season)return ''
 const log=state.chats[id]
 const names=[season.title,...season.chapters.map(c=>c.name)]
 return '<ol class="chapters">'+names.map((title,k)=>{
  const now=log&&episodeAt(id,log)===k+1
  return `<li class="${now?'here':''}"><span>${k+1}화</span> ${title}${now?' · '+(log.turn===lengthOf(id)?'완결':'최근 읽음'):''}</li>`
 }).join('')+'<li><span>외전</span> 못다 한 이야기</li></ol>'
}
function chapterStart(id,log,j){
 const season=seasons[id],offset=stories[id].steps.length
 const {opening,chapter}=seasonState(id,log,j)
 const n=(j-offset)/4
 const image=n===1?'':sceneMarkup([n?'places':'objects',season.tile])
 return `<section class="chapter"><small>제${n+2}화</small><h2>${chapter.name}</h2>${image}<p class="narrative">${opening}</p></section>`
}
function seasonTurn(id,log,j,mine,say){
 const n=j-stories[id].steps.length
 const before=n%4===0?chapterStart(id,log,j):''
 const {options,hint}=seasonState(id,log,j)
 const k=log.history[j].choice
 const [,line,ending]=options[k]
 if(ending)return mine+`<div class="ending finale"><small>4화 완결 · ${k===2?'숨은 ':''}결말 ${k+1} / 3</small><h2>${line}</h2><p class="narrative">${ending}</p>${k===2?'':`<details class="secret-tip"><summary>숨은 결말 힌트</summary><p>${hint}</p></details>`}${album(id)}</div>`
 const speaker=stories[id].cast?Number(line[0]):0
 return before+mine+'<div class="beat">'+say(stories[id].cast?line.slice(1):line,speaker)+'</div>'
}
function seasonChoices(id,log){
 return seasonState(id,log).options.map(([text])=>[text,phraseMatcher(text)])
}
function phraseMatcher(text){
  const words=text.match(/[가-힣a-zA-Z0-9]+/g)||[]
  const stems=words.map(w=>w.replace(/(에서|으로|에게|한다|하다|한다면|하고|부터|처럼|까지|세요|는다|을|를|에|로|에다|와|과|다)$/,'')).filter(w=>w.length>=2)
  return {test:value=>stems.some(w=>value.includes(w))}
}

function collectEnding(id,choice){
 state.finals??={}
 const seen=state.finals[id]??=[]
 if(!seen.includes(choice))seen.push(choice)
}
function album(id){
 const seen=state.finals?.[id]||[]
 if(!seen.length)return ''
 return `<details class="album"><summary>내가 본 결말 ${seen.length} / 3</summary>`+
 seasons[id].chapters[2].endings.map(([,title,text],k)=>seen.includes(k)
  ?`<details><summary>${title}</summary><p>${text}</p></details>`
  :`<small>${k===2?'숨은 결말':'결말 '+(k+1)} · 미발견</small>`).join('')+'</details>'
}
function contents(){
 const arc=seasons[current],log=state.chats[current]
 const episode=episodeAt(current,log)
 modal.setAttribute('aria-label','회차 목차')
 modal.innerHTML=`<div class="sheet toc"><h2>회차 목차</h2>
 <button class="round close" aria-label="닫기" onclick="modal.close()">${svg('x')}</button>
 ${[arc.title,...arc.chapters.map(c=>c.name)].map((title,k)=>
  `<button class="jump" ${k<episode?'':'disabled'} onclick="readFrom(${k+1})"><span>${k+1}화</span> ${title} ${k<episode?svg('right'):''}</button>`
 ).join('')}
 <button class="jump" ${log.turn===lengthOf(current)?'':'disabled'} onclick="readFrom(5)"><span>외전</span> 못다 한 이야기 ${log.turn===lengthOf(current)?svg('right'):''}</button>${album(current)}
 <button class="primary" onclick="readFrom(0)">최근 대화로</button></div>`
 modal.showModal()
}
function readFrom(episode){
 modal.close()
 if(episode===5&&!state.chats[current].extraOpen){
  state.chats[current].extraOpen=true
  refreshDialogue()
 }
 const area=app.querySelector('.messages')
 if(episode<=1){area.scrollTop=episode?0:area.scrollHeight;return}
 const chapter=episode===5?area.querySelector('.after'):area.querySelectorAll('.chapter')[episode-2]
 area.scrollTop+=chapter.getBoundingClientRect().top-area.getBoundingClientRect().top
}
