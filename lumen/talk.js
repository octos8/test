// Conversation beats belong to the space before a plot choice. Keep them out
// of history: the original branches and saved ending keys depend on its indices.
function conversationAt(id,log){
 const turn=log.turn
 const scene=conversations[id]?.scenes[turn]
 const past=log.talks?.[turn]||[]
 const extra=turn===lengthOf(id)
 const available=[]
 if(scene){
  for(let first=0;first<scene.length;first+=2){
   const index=first+Number(past.some(m=>m.index===first))
   if(!past.some(m=>m.index===index))available.push(index)
  }
  const follow=(past.at(-1)?.index??-2)+1
  if(follow%2===1&&available.includes(follow))available.unshift(...available.splice(available.indexOf(follow),1))
 }
 const open=scene&&(!extra||log.extraOpen)
 return {past,scene,extra,open,available,active:!!(open&&available.length&&(extra||turn!==log.focus))}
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
function switchMode(){
 const log=state.chats[current]
 const text=document.querySelector('#line')?.value
 const pending=document.querySelector('#hint')?.dataset.pending
 if(log.turn===lengthOf(current))log.extraOpen=!log.extraOpen
 else if(log.turn===log.focus)delete log.focus
 else log.focus=log.turn
 refreshDialogue()
 if(log.focus===log.turn&&log.talks?.[log.turn]?.length)showPlot()
 if(log.extraOpen&&!conversationAt(current,log).available.length)readFrom(5)
 if(text&&document.querySelector('#line')){
  document.querySelector('#line').value=text
  if(pending)askChoice()
 }
}
function playedLines(id,log,turn,say){
 const data=conversations[id]
 const scene=data?.scenes[turn]
 const extra=turn===lengthOf(id)
 if(!scene||(extra&&!log.extraOpen))return ''
 const past=log.talks?.[turn]||[]
 const start=extra?`<section class="after"><small>완결 후 외전</small><h2>못다 한 이야기</h2><p class="narrative">${data.memory}</p></section>`:''
 return start+past.map(({index,user})=>{
  const {reply}=scene[index]
  const cast=stories[id].cast
  const speaker=cast?Number(reply[0]):0
  return `<div class="bubble mine">${escapeHTML(user)}</div>`+say(cast?reply.slice(1):reply,speaker)
 }).join('')+(extra&&past.length===scene.length?'<div class="signoff">외전 끝</div>':'')
}
function askChoice(){
 const hint=document.querySelector('#hint')
 hint.textContent='어느 선택지에 가까운가요? 아래에서 선택하면 작성한 대사로 진행해요.'
 hint.dataset.pending='1'
}
function promptHeader(info){
 const remaining=info.scene?.length-info.past.length
 const text=info.extra?'외전':info.active?'더 대화하기':'이야기 선택'
 let action=''
 if(info.extra)action='<button onclick="switchMode()">결말로 돌아가기</button>'
 else if(remaining>0)action=`<button onclick="switchMode()">${info.active?'본편 선택지 보기':'더 대화하기 ('+remaining+')'} ${svg('right')}</button>`
 else if(info.past.length)action='<button onclick="showPlot()">직전 장면 보기</button>'
 return `<div class="promptbar"><span>${text}${info.active?' · '+remaining+'개 남음':''}</span>${action}</div>
 <small id="hint" aria-live="polite"></small>`
}
function showPlot(){
 const area=app.querySelector('.messages')
 const last=Array.from(area.querySelectorAll('.beat')).at(-1)
 if(last)area.scrollTop+=last.getBoundingClientRect().top-area.getBoundingClientRect().top-8
}
function finishedButtons(log,info,pause){
 const menu='<button class="secondary" onclick="leave()">돌아가기</button>'
 if(info.extra&&info.open)return `<div class="row book-actions">${menu}<button class="primary" onclick="switchMode()">결말로 돌아가기</button></div>`
 const last=info.scene?`<button class="primary" onclick="switchMode()">${info.past.length?info.available.length?'외전 이어보기':'외전 다시 보기':'외전 대화 시작'} →</button>`:
 pause?'<button class="primary" onclick="startNext()">2화 계속 읽기 →</button>':'<button class="primary" onclick="restart()">처음부터</button>'
 return `<div class="row book-actions">${menu}<button class="secondary" onclick="rewind()">선택 바꾸기</button>${last}</div>`
}
