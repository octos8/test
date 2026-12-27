// Conversation beats belong to the space before a plot choice. Keep them out
// of history: the original branches and saved ending keys depend on its indices.
function conversationAt(id,log){
 const turn=log.turn
 const scene=conversations[id]?.scenes[turn]
 const extra=turn===lengthOf(id)
 const pause=seasons[id]&&turn===stories[id].steps.length&&!log.continued
 const lines=log.talks?.[turn]||[]
 const past=(pause?log.interlude:extra&&!log.extraOpen?log.coda:lines)||[]
 const authored=lines.filter(m=>m.index!=null)
 const available=[]
 if(scene){
  for(let first=0;first<scene.length;first+=2){
   const index=first+Number(authored.some(m=>m.index===first))
   if(!authored.some(m=>m.index===index))available.push(index)
  }
  const follow=(authored.at(-1)?.index??-2)+1
  if(follow%2===1&&available.includes(follow))available.unshift(...available.splice(available.indexOf(follow),1))
 }
 const open=!extra||!!log.extraOpen
 return {past,scene,extra,open,pause,lines,authored,available,active:!!(scene&&open&&available.length&&(extra||turn!==log.focus))}
}
function talkOptions(info){
 return info.available.map(index=>{
  const text=info.scene[index].label
  return [text,phraseMatcher(text),index]
 })
}
function rememberLine(log,index,user){
 const talks=log.talks??={}
 const past=talks[log.turn]??=[]
 past.push({index,user})
 delete log.focus
}
function refreshDialogue(){
 state.chats[current].time=Date.now()
 save()
 renderChat()
}
function toggleSuggestions(open){
 const panel=document.getElementById('suggestions')
 if(!panel)return
 const area=app.querySelector('.messages')
 const end=area.scrollHeight-area.scrollTop-area.clientHeight<8
 const visible=open??panel.hidden
 panel.hidden=!visible
 const button=app.querySelector('.suggest')
 button.setAttribute('aria-expanded',String(visible))
 button.querySelector('span').textContent=visible?'접기':'추천'
 if(end)area.scrollTop=area.scrollHeight
}
function switchMode(){
 const log=state.chats[current]
 const text=document.querySelector('#line')?.value
 const expanded=!!document.querySelector('#suggestions:not([hidden])')
 if(log.turn===lengthOf(current))log.extraOpen=!log.extraOpen
 else if(log.turn===log.focus)delete log.focus
 else log.focus=log.turn
 refreshDialogue()
 if(expanded&&log.turn!==lengthOf(current))toggleSuggestions(true)
 if(log.focus===log.turn&&log.talks?.[log.turn]?.length)showPlot()
 if(log.extraOpen&&!conversationAt(current,log).available.length&&log.talks?.[log.turn]?.at(-1)?.index!=null)readFrom(5)
 if(text&&document.querySelector('#line')){
  document.querySelector('#line').value=text
 }
}
function freeLines(lines,say){
 return (lines||[]).map(({user,reply,speaker})=>
  `<div class="bubble mine">${escapeHTML(user)}</div>`+say(escapeHTML(reply),speaker)).join('')
}
function playedLines(id,log,turn,say){
 const data=conversations[id]
 const scene=data?.scenes[turn]
 const extra=turn===lengthOf(id)
 const coda=extra?freeLines(log.coda,say):''
 if(extra&&!log.extraOpen)return coda
 const past=log.talks?.[turn]||[]
 const start=extra&&scene?`<section class="after"><small>완결 후 외전</small><h2>못다 한 이야기</h2><p class="narrative">${data.memory}</p></section>`:''
 let scripted=0
 return coda+start+past.map(line=>{
  const {index,user}=line
  if(index==null)return freeLines([line],say)
  const {reply}=scene[index]
  const cast=stories[id].cast
  const speaker=cast?Number(reply[0]):0
  const signoff=extra&&++scripted===scene.length?'<div class="signoff">외전 끝 · 자유롭게 더 이야기해 보세요</div>':''
  return `<div class="bubble mine">${escapeHTML(user)}</div>`+say(cast?reply.slice(1):reply,speaker)+signoff
 }).join('')
}
function promptHeader(info){
 const remaining=(info.scene?.length||0)-info.authored.length
 const text=info.extra?'외전 대사':info.active?'이런 말은 어때요?':'본편 대사'
 let action=''
 if(info.extra)action='<button onclick="switchMode()">결말로 돌아가기</button>'
 else if(remaining>0)action=`<button onclick="switchMode()">${info.active?'본편 대사 보기':'다른 대사 보기'} ${svg('right')}</button>`
 else if(info.past.length&&!info.extra)action='<button onclick="showPlot()">직전 장면 보기</button>'
 return `<div class="promptbar"><span>${text}</span>${action}</div>
`
}
function showPlot(){
 const area=app.querySelector('.messages')
 const last=Array.from(area.querySelectorAll('.beat')).at(-1)
 if(last)area.scrollTop+=last.getBoundingClientRect().top-area.getBoundingClientRect().top-8
}
function finishedButtons(log,info,pause){
 const menu='<button class="secondary" onclick="leave()">돌아가기</button>'
 if(info.extra&&info.open)return `<div class="row book-actions">${menu}<button class="primary" onclick="switchMode()">결말로 돌아가기</button></div>`
 const last=info.scene?`<button class="primary" onclick="switchMode()">${info.lines.length?info.available.length||info.lines.at(-1)?.kind?'외전 이어보기':'외전 다시 보기':'외전 대화 시작'} →</button>`:
 pause?'<button class="primary" onclick="startNext()">2화 계속 읽기 →</button>':'<button class="primary" onclick="restart()">처음부터</button>'
 return `<div class="row book-actions">${menu}<button class="secondary" onclick="rewind(false,true)">선택 바꾸기</button>${last}</div>`
}
