const aiApiBase=(()=>{
 if(document.querySelector('meta[name="lumen-ai"]'))return '/lumen/api/'
 const configured=document.querySelector('meta[name="lumen-ai-api"]')?.content
 if(!configured||location.protocol!=='https:')return ''
 try{
  const url=new URL(configured)
  if(url.protocol!=='https:'||url.username||url.password||url.search||url.hash||url.pathname!=='/lumen/api/')return ''
  return url.href
 }catch{return ''}
})()
const aiAvailable=()=>!!aiApiBase
const aiSessionKey=aiApiBase.startsWith('https:')?'lumen.ai.session:'+aiApiBase:'lumen.ai.session'
let aiCode='',aiPage=null,aiBusy=false,aiEarlier=false,aiCredits=0,aiTurns=[],aiDraft=null
let aiStartingHostedServer=false
function savedAiSession(){
 try{
  const entry=JSON.parse(sessionStorage.getItem(aiSessionKey)||'{}')
  return {code:entry.code||'',pending:entry.pending||null}
 }catch{return {code:'',pending:null}}
}
function saveAiSession(){
 try{sessionStorage.setItem(aiSessionKey,JSON.stringify({code:aiCode,pending:aiDraft}))}catch{}
}
function aiEntry(className='secondary'){
 return aiAvailable()?'<button class="'+className+'" onclick="openAi()">AI 스토리 이어쓰기</button>':''
}
function aiLinked(){return aiAvailable()&&location.hash==='#ai-summoner'}
async function startHostedAi(){
 if(!aiApiBase.startsWith('https:')||aiStartingHostedServer)return
 aiStartingHostedServer=true
 try{
  // A normal page visit can wake the server while the player enters a code.
  await fetch(new URL('../',aiApiBase),{
   method:'HEAD',mode:'no-cors',credentials:'omit',cache:'no-store',
   signal:AbortSignal.timeout(90_000),
  })
 }catch{
  // The authenticated request handles errors when the player opens the story.
 }finally{
  aiStartingHostedServer=false
  const notice=document.querySelector('[data-ai-warmup]')
  if(notice)notice.textContent=''
 }
}
function openAi(writeHistory=true){
 if(!aiAvailable())return
 if(writeHistory&&location.hash!=='#ai-summoner'){
  history.pushState({ai:true},'',location.pathname+location.search+'#ai-summoner')
 }
 if(document.querySelector('#modal').open)document.querySelector('#modal').close()
 const saved=savedAiSession()
 aiCode=saved.code
 aiDraft=saved.pending
 if(aiCode&&!aiPage&&!aiBusy)resumeAi()
 else{
  if(!aiCode&&!aiPage&&!aiBusy)startHostedAi()
  drawAi()
 }
}
async function aiCall(path,options={}){
 const response=await fetch(aiApiBase+path,{
  ...options,
  headers:{Authorization:'Bearer '+aiCode,...options.headers},
  credentials:'same-origin',
  redirect:'error',
  signal:AbortSignal.timeout(125_000),
 })
 const body=await response.json()
 if(!response.ok)throw Object.assign(new Error(body.error||'요청을 처리하지 못했어요.'),{status:response.status})
 return body
}
function closeAi(){
 if(aiBusy)return
 aiCode='';aiPage=null;aiDraft=null;aiTurns=[];aiEarlier=false;aiCredits=0
 try{sessionStorage.removeItem(aiSessionKey)}catch{}
 drawAi()
}
async function resumeAi(event){
 event?.preventDefault()
 if(aiBusy)return
 if(event)aiCode=event.currentTarget.elements.code.value.trim()
 aiBusy=true
 drawAi()
 try{
  const story=await aiCall('story')
  aiPage='story';aiTurns=story.turns;aiEarlier=story.hasEarlier;aiCredits=story.credits
  saveAiSession()
  drawAi()
 }catch(error){
  if(error.status===401){
   aiCode='';aiDraft=null;saveAiSession()
  }
  aiPage=null
  drawAi(error.message)
 }finally{
  aiBusy=false
  syncAiControls()
 }
}
function aiBack(){
 if(history.state?.ai)history.back()
 else go(0)
}
function drawAi(notice=''){
 if(!aiLinked())return
 if(!aiPage){
  const warming=!notice&&!aiBusy&&aiStartingHostedServer
  const status=notice||(aiBusy?'저장된 대화를 불러오는 중이에요.':warming?'서버에 연결하는 중이에요. 그동안 플레이 코드를 입력할 수 있어요.':'')
  app.innerHTML=`<main class="ai-gate"><button class="round" aria-label="뒤로" onclick="aiBack()">${svg('back')}</button>
  <h1>F급인 내 소환수는 S급</h1><p>대사를 쓰면 AI가 다음 장면을 이어 써요. AI 답변 모드는 무료 스토리와 대화 기록을 따로 저장합니다. 완료된 응답마다 1크레딧이 차감됩니다. AI 응답을 위해 대화가 모델 서비스로 전송됩니다.</p>
  <form class="ai-code" onsubmit="resumeAi(event)">
  <label for="ai-code">플레이 코드</label>
  <input id="ai-code" type="password" name="code" autocomplete="off" spellcheck="false" value="${aiBusy?escapeHTML(aiCode):''}" ${aiBusy?'disabled':''} required>
  <button class="primary" ${aiBusy?'disabled':''}>${aiBusy?'불러오는 중':'스토리 열기'}</button></form>
  <p class="ai-notice" role="status" ${warming?'data-ai-warmup':''}>${escapeHTML(status)}</p></main>`
  return
 }
 const last=aiTurns.at(-1)
 const status=last?last.seq+'턴 · '+last.scene:'청운역 승강장'
 const intro=aiEarlier||aiTurns[0]?.seq>1?'':`<p class="narrative rescue-intro">${escapeHTML(rescueIntro)}</p>
 <div class="speaker">${portrait(summoner.cast[0])}세리아 · 빙결의 여왕</div>${sceneMarkup(['cast',0])}<div class="bubble">${escapeHTML(rescueFirst)}</div>`
 const lines=turn=>turn.lines.map(({speaker,text})=>{
  if(speaker==='서술')return `<p class="narrative event">${escapeHTML(text)}</p>`
  const index=rescueRoster.findIndex(person=>person.name===speaker)
  const person=rescueRoster[index]
  const speakerHeader=person?`${rescuePortrait(index)}${person.name} · ${person.role}`:escapeHTML(speaker)
  return `<div class="speaker ${person?'':'npc-speaker'}">${speakerHeader}</div><div class="bubble">${escapeHTML(text)}</div>`
 }).join('')
 const logged=aiTurns.map(turn=>`<div class="rescue-turn"><div class="bubble mine">${escapeHTML(turn.player)}</div>${lines(turn)}</div>`).join('')
 app.innerHTML=`<div class="chat rescue ai-chat">
 <div class="head row"><button class="round" aria-label="뒤로" onclick="aiBack()">${svg('back')}</button>
 <div class="identity">${art(featured,'avatar')}<div><b>${summoner.title}</b><small>${escapeHTML(status)}</small></div></div>
 <button class="subtle ai-logout" onclick="closeAi()" ${aiBusy?'disabled':''}>코드 변경</button></div>
 <div class="hud" aria-live="polite">남은 크레딧 ${aiCredits} · 응답당 1 ${summonRosterButton()}</div>
 <section class="messages" role="log" aria-label="AI 대화 내용">
 ${aiEarlier?'<button class="secondary ai-older" onclick="loadAiEarlier()">이전 대화 보기</button>':''}${intro}${logged}
 ${aiBusy&&aiDraft?`<div class="bubble mine">${escapeHTML(aiDraft.player)}</div><p class="narrative">다음 장면을 쓰는 중…</p>`:''}</section>
 <section class="chatfoot">
 <p class="ai-notice" role="status">${escapeHTML(notice || (aiCredits===0?'크레딧을 충전하면 이 장면에서 이어갈 수 있어요.':''))}</p>
 <form class="composer" onsubmit="sendAi(event)">
 <input id="ai-line" name="line" maxlength="500" autocomplete="off" enterkeyhint="send" aria-label="내 대사나 행동" placeholder="대사나 행동을 입력하세요" value="${escapeHTML(aiDraft?.player||'')}" ${aiBusy||!aiCredits?'disabled':''}>
 <button class="round" aria-label="보내기" ${aiBusy||!aiCredits?'disabled':''}>${svg('send')}</button>
 </form>
 ${!aiCredits?'<button class="subtle ai-refresh" onclick="refreshAiBalance()">잔액 새로고침</button>':''}</section></div>`
 const area=app.querySelector('.messages')
 if(aiTurns.length||aiDraft)area.scrollTop=area.scrollHeight
}
function syncAiControls(){
 if(!aiLinked())return
 const codeSubmit=document.querySelector('.ai-code button')
 if(codeSubmit){codeSubmit.disabled=aiBusy;codeSubmit.textContent=aiBusy?'불러오는 중':'스토리 열기'}
 const codeInput=document.querySelector('#ai-code')
 if(codeInput)codeInput.disabled=aiBusy
 document.querySelectorAll('.ai-logout,#ai-line,.ai-chat .composer button').forEach(el=>{
  el.disabled=aiBusy||(!el.classList.contains('ai-logout')&&!aiCredits)
 })
}
async function refreshAiBalance(){
 const code=aiCode
 try{
  const story=await aiCall('story')
  if(aiCode!==code||!aiPage||aiBusy)return
  aiCredits=story.credits;aiTurns=story.turns;aiEarlier=story.hasEarlier
  drawAi()
 }catch(error){if(aiCode===code)drawAi(error.message)}
}
async function loadAiEarlier(){
 if(aiBusy||!aiEarlier||!aiTurns.length)return
 const button=document.querySelector('.ai-older')
 if(button?.disabled)return
 if(button)button.disabled=true
 const code=aiCode
 try{
  const story=await aiCall('story?before='+aiTurns[0].seq)
  if(aiCode!==code||!aiPage)return
  aiTurns=story.turns.concat(aiTurns);aiEarlier=story.hasEarlier
  drawAi()
  const area=app.querySelector('.messages')
  if(area)area.scrollTop=0
 }catch(error){if(aiCode===code)drawAi(error.message)}
}
async function sendAi(event){
 event.preventDefault()
 if(aiBusy||!aiCredits)return
 const player=event.currentTarget.elements.line.value.trim()
 if(!player)return
 if(aiDraft?.player!==player)aiDraft={player,nonce:crypto.randomUUID()}
 saveAiSession()
 aiBusy=true
 drawAi()
 let notice=''
 try{
  const result=await aiCall('turn',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(aiDraft)})
  if(!aiTurns.some(turn=>turn.seq===result.turn.seq))aiTurns.push(result.turn)
  aiCredits=result.credits
  aiDraft=null
  saveAiSession()
 }catch(error){
  if(error.status===402)aiCredits=0
  notice=error.status?error.message:'연결이 끊겼어요. 같은 대사를 다시 보내면 기존 요청을 확인해요.'
 }finally{
  aiBusy=false
  drawAi(notice)
  document.querySelector('#ai-line')?.focus({preventScroll:true})
 }
}
