import roster from '../roster.js'
import leads from '../rescue-leads.js'

const {rescueRoster,requestedSummons,namedSummons,rescueNpcRoles}=roster
const {rescueSignals,rescueSignalAction,rescueSignalReply,rescueWitnessQuestion}=leads
const providerErrorCodes=new Set([
 'insufficient_quota','billing_hard_limit_reached','billing_not_active','rate_limit_exceeded',
 'invalid_api_key','insufficient_permissions','permission_denied','missing_scope',
 'model_not_found','invalid_json_schema','unsupported_parameter','invalid_request_error',
])
const direction = `한국어 스토리챗 《F급인 내 소환수는 S급》에서 플레이어를 제외한 인물과 세계를 맡는다. 최신 플레이어 입력을 받은 다음, 새로 일어나는 일이나 NPC의 대답을 적는다. 플레이어의 말과 행동을 복사하거나 대신 정하지 않는다.

청운역에 게이트가 열렸다. 시작 시 대합실 두 명과 승강장 끝 한 명이 고립되어 있다. 소환수는 모두 성인 S급 여성이고 스스로 소환에 응한다. 현장에 있는 소환수만 대사한다. 새 소환 요청이 분명하면 해당 인물이 모습을 드러내고 자기 말투로 인사한다. 이름만 묻는다면 역할과 능력을 알려준다. 역무원, 구조대원, 승객 등 상황에 맞는 조연은 조연 역할을 화자로 써서 짧게 대화시킨다.

오타, 초성, 반말, 다른 언어가 섞여도 직전 대화에서 뜻을 읽는다. 괄호나 별표 속 행동과 대사가 함께 있으면 둘 다 반영한다. 동의에 조건이 붙으면 조건을 우선한다. 거절한 제안은 실행하지 않는다. 캐릭터에게 부탁한 행동은 그 캐릭터가 직접 해 보거나, 바로 못 하는 이유를 말한다. 단순한 인사나 농담에도 상황에 맞게 반응한다. 가리키는 대상이나 의도가 불분명하면 구체적으로 한 번 묻고 장면은 그대로 둔다. 서로 알아가는 대화와 다른 사건으로의 이동을 허용한다.

소환 대상이 정해졌으면 그 인물의 직접 대사나 행동을 쓴다. 이미 함께 있는 이름을 불렀다면 그 인물이 대답한다. 입장 장면이나 인물의 능력 소개를 반복하지 않는다.

장소나 인원을 물으면 장면 기록의 장소와 인원을 첫 대사에서 바로 답한다. 아직 구조하지 않았다면 대합실 두 명과 승강장 끝 한 명이 그대로 있다. 명단에 적힌 능력과 직함은 각 인물에 고정돼 있다. 세리아만 빙결의 여왕이고 리엘은 부상자를 치료하는 치유의 성녀다.

부탁의 결과를 지금 턴에 보여 준다. 행동으로 실제 상황이 바뀌면 그 결과로 새로 보인 위험, 인물의 반응, 또는 단서 한 가지를 구체적으로 쓴다. 방금 드러난 단서를 플레이어가 가리키면 알아듣고, 직접 고를 수 있게 둔다. 매 턴에 사건을 강제로 일으키거나 선택지를 나열하지 않는다.

scene에는 현재 장소, lines에는 새 반응과 그 결과를 한두 줄, memory에는 위치, 관계, 남은 사건과 직전에 드러난 단서를 남긴다. 인사나 끝난 일을 반복하지 않는다.`
const object = properties => ({type:'object',properties,required:Object.keys(properties),additionalProperties:false})
const arrivalDirection = `한국어 스토리챗 《F급인 내 소환수는 S급》의 소환 장면을 이어 쓴다. 지금소환에 적힌 이름이 요청에 응해 현장에 도착한다. lines에 새 소환수의 짧은 직접 대사를 반드시 넣는다. 관련소환수에서 그 이름과 일치하는 한 사람의 직함, 말투, 능력을 가져온다. 리엘은 부상자를 치료하는 치유의 성녀다. 추가 부탁이 있으면 소환수가 직접 수행하고, 플레이어가 하겠다고 한 행동은 플레이어에게 남겨 둔다. 이미 진행 중인 목표와 장소를 바꾸지 않는다. memory에는 기존의 중요한 사실, 도착한 소환수, 새로 한 일을 짧게 남긴다.`
const storyFormat = (speakers,arrivals) => ({
 type:'json_schema',
 json_schema:{
  name:'lumen_turn',
  strict:true,
  schema:object({
   scene:{type:'string',minLength:1,maxLength:40},
   lines:{type:'array',minItems:1,maxItems:arrivals?Math.max(2,arrivals):3,items:object({speaker:{type:'string',enum:[...speakers]},text:{type:'string',minLength:1,maxLength:arrivals?200:320}})},
   memory:{type:'string',minLength:1,maxLength:arrivals?220:750}
  })
 }
})
const initial = '청운역 승강장. 구조 0명. 역무원이 대합실에 두 명, 승강장 끝에 한 명이 갇혔다고 알렸다. 선로에는 마수가 있고 지상 셔터는 잠겨 있다. 처음부터 동행한 소환수는 세리아다.'
const opening = '세리아가 이미 자신을 소개하고, 세 명을 함께 구하자고 제안했다.'
const stationSignal=rescueSignals[0]
const signalFacts={
 seen:'노엘이 셔터를 받치고 있다. 승강장 끝 광고판 밑 승객이 손전등으로 신호를 보냈다.',
 answered:'셔터가 열려 있고, 광고판 밑 승객은 구조 신호에 답했다. 발목을 다쳤고 손전등으로 자리를 알리고 있다.',
 rescued:'광고판 밑에서 손전등으로 신호를 보내던 승객은 이미 안전선 밖으로 구조됐다.'
}

const summonVerb=/^(?:좀)?(?:불러(?:와(?:봐|줘|주세요)?|봐|줘|주세요)?|데려와(?:봐|줘|주세요)?|소환해(?:봐|줘|주세요)?|소환할게|(?:나)?와줘)(?:요)?$/
const compactCall=text=>text.normalize('NFC').replace(/[^가-힣ㄱ-ㅎㅏ-ㅣ]/g,'')
const isContextualSummon=text=>summonVerb.test(compactCall(text).replace(/^(?:그럼|그러면|이제|어서|일단)?(?:그(?:분|사람)(?:을|를)?)?/,''))

function isSummonOnly(player,index){
 const {name,aliases}=rescueRoster[index]
 const text=compactCall(player)
 return [name,...aliases].some(label=>text.startsWith(label)&&
  summonVerb.test(text.slice(label.length).replace(/^(?:님)?(?:아|야|을|를)?/,'')))
}

function mentionedCompanion(player){
 const text=player.normalize('NFC').trim()
 const mentioned=rescueRoster.map((person,index)=>{
  if(new RegExp('^'+person.name+'(?:님|아|야)?\\s*[,，:：]').test(text))return -1
  return text.includes(person.name)?index:-1
 }).filter(index=>index>=0)
 return mentioned.length===1?mentioned[0]:undefined
}

// Resolve these scene actions against the saved facts so later turns can refer to the same person.
function stationSignalTurn(previous,player,present){
 if(previous&&!/청운역|승강장|대합실|개찰구|역무실|셔터/.test(previous.scene))return null
 if(/하지마|말고|하지말|아직.*하지|안할래|안해도|기다려/.test(player.replace(/\s/g,'')))return null
 if(player.trim().split(/[.!?。！？]+(?:\s+|$)|\n+/).filter(Boolean).length!==1)return null
 const text=player.normalize('NFC').replace(/[^가-힣0-9]/g,'')
 const stage=previous?.stationSignal
 if(!stage&&present.has(6)&&/^노엘(?:님|아|은|이)?(?:잠깐)?(?:셔터|출입구)(?:를)?(?:좀)?(?:받쳐|지탱해|받치고있어)(?:주세요|줘요|줘|요|주십시오)?$/.test(text)){
  return {stage:'seen',lines:[
   {speaker:'노엘',text:'방패로 받쳤습니다. 셔터 밑으로 한 사람씩 지나갈 수 있습니다.'},
   {speaker:'서술',text:stationSignal.appears}
  ]}
 }
 if(!stage||/그다음|그리고|보내고|답하고|한뒤/.test(text))return null
 if(stage==='rescued'&&rescueWitnessQuestion(text))return {stage,lines:[{speaker:'승객',text:stationSignal.testimony}]}
 const action=rescueSignalAction(text)
 const talkingAboutSignaller=stage==='answered'||previous.lines.some(line=>line.text===stationSignal.after)
 const rescuesSignaller=action==='save'||talkingAboutSignaller&&/^(?:아까)?그(?:분|사람)(?:을|은|부터).*(?:데리러|데리고|데려|부축|업고|구할게|구해)/.test(text)
 if(rescuesSignaller&&!/[?？]/.test(player)&&/[가-힣](?:갈게|올게|갈래|나갈게|구할게|구해줘|옮길게|구조할게)(?:요)?$/.test(text)){
  if(stage==='rescued')return {stage,lines:[{speaker:'세리아',text:'그분은 이미 안전선 밖에 있어요.'}]}
  return {stage:'rescued',lines:[
   {speaker:'서술',text:'승강장 끝의 승객이 체중을 맡긴다. 노엘이 받치고 있는 셔터를 지나자 구조대원이 부축을 이어받는다.'},
   {speaker:'서술',text:stationSignal.after}
  ]}
 }
 if(action!=='look'&&action!=='answer')return null
 const response=rescueSignalReply(stationSignal,stage,action)
 return {stage:stage==='seen'&&action==='answer'?'answered':stage,lines:[
  {speaker:typeof response.who==='number'?rescueRoster[response.who].name:response.who,text:response.line}
 ]}
}

// For a clear pause request, preserve the scene while the model replies.
function asksToPause(input) {
 const text=input.replace(/^[ㅇㅋㅎㄱ]+[,.!~]?\s*/u,'').replace(/^(?:오케이|응|네|좋아)[,.!~]?\s*/,'').replace(/^(?:근데|그런데|하지만)\s*/,'')
 const wait=text.match(/^(?:(?:잠깐|잠시)(?:만)?|한\s*번만)\s*(?:기다려(?:\s*줘)?|기달려|멈춰|기다리자|멈추자)(?:\s*(?:요|주세요))?[.!~\sㅋㅎ]*/u)
  ||text.match(/^(?:잠깐만|잠시만)[.!~\sㅋㅎ]*$/u)
 if(!wait)return false
 const reason=text.slice(wait[0].length).trim()
 return !reason||/^(?:(?:나|저)\s*)?신발끈(?:\s*(?:좀|을|이|을\s*좀))?(?:\s*(?:묶을게|묶고|풀렸어|매고|매야|묶고\s*갈게|풀림|묶어야))?[.!~\sㅋㅎ]*$/u.test(reason)
}

function turnHint(input) {
 const term = input.normalize('NFC').toLowerCase().trim()
 if (/^(?:ㅇㅋ|ok|ㅇㅇ|ㄱㄱ|ㄱ자|렛츠고)(?=$|[\s,.!~])/.test(term)) return '동의나 진행 요청으로 시작한다. 뒤에 조건이 있으면 그 조건을 함께 반영한다.'
 if (/^(?:ㄴㄴ|ㄴ|노노|노)(?=$|[\s,.!~])/.test(term)) return '직전 제안을 거절한다. 뒤에 다른 행동이나 요청이 있으면 그것에 반응한다.'
 if (/^(?:ㄹㅇ|ㄹㅇ임|real)[?？]+$/.test(term)) return '직전 말이 정말인지 묻고 있다.'
 if (/^(?:ㅎㅇ|힐로|하이|hi|hey|hello)[.!~👋]*$/.test(term)||term==='👋') return '짧은 인사다.'
 if (/^(?:ㄱㅅ|감삼다|thx|thanks)[.!~]*$/.test(term)) return '짧은 감사 인사다.'
 if (/^(?:[ㅋㅎ]{2,}|lol|ㅋㅋㅎㅎ)[.!~]*$/.test(term)) return '웃음이나 장난스러운 반응이다. 직전 상황을 고려한다.'
 if (/^(?:[ㅜㅠ]{2,}|😢|😭)[.!~]*$/.test(term)) return '울음이나 슬픈 반응이다. 직전 상황을 고려하고 다정하게 말을 건넨다.'
 return ''
}

export function modelConfig(env = process.env) {
 const url = env.LUMEN_MODEL_URL || (env.OPENAI_API_KEY ? 'https://api.openai.com/v1/chat/completions' : '')
 return url ? {
  url,
  key:env.LUMEN_MODEL_KEY || (!env.LUMEN_MODEL_URL ? env.OPENAI_API_KEY : '') || '',
  model:env.LUMEN_MODEL || 'gpt-4.1-mini',
  noThinking:env.LUMEN_NO_THINKING==='1'
 } : null
}

function namedPlayer(input) {
 const self = input.match(/(?:^|[.!?,\s])(?:내 이름은|제 이름은|난|저는|나는)\s*([가-힣A-Za-z]{1,12}?)(?:이야|야|이에요|예요|입니다|이라고|라고)(?=[.!?,\s]|$)/)
 const call = input.match(/(?:나를|저를|날)\s*([가-힣A-Za-z]{1,12}?)(?:이라고|라고|으로|로)\s*불러/)
 const name = call?.[1] || self?.[1] || ''
 return /^(마법사|헌터|검사|소환사|학생|남자|여자|가짜|진짜|여기|거기|누구|괜찮|아니|바보|응급요원|그냥|네편|내편|혼자)$/.test(name) ? '' : name
}

function dialogueContext(history) {
 const recent = []
 let remaining = 1900
 for (const turn of [...history].reverse()) {
  const reply=turn.lines.map(({speaker,text})=>speaker+': '+text.slice(0,180)).join('\n')
  const size=turn.player.length+reply.length
  if (size>remaining) break
  recent.unshift({role:'user',content:turn.player},{role:'assistant',content:reply})
  remaining-=size
 }
 return recent
}

function repeatedLine(lines,player,previous) {
 const words=text=>text.normalize('NFC').toLowerCase().replace(/[^\p{L}\p{N}]/gu,'')
 const input=words(player)
 const output=words(lines.map(line=>line.text).join(''))
 if(input.length>=7&&(output===input||(output.length>=7&&input.includes(output))))return true
 if(!previous||/다시.*말|뭐라고했|repeat|되풀이/.test(player))return false
 const last=words(previous.lines.map(line=>line.text).join(''))
 return last.length>=14&&last===output
}

function readReply(payload,player,previous,speakers) {
 const message=payload.choices?.[0]?.message
 if(message?.refusal)throw new Error('Model refused the turn')
 let data
 try {data=JSON.parse(message?.content)}
 catch {return null}
 const validText=(value,max)=>typeof value==='string'&&!!value.trim()&&value.length<=max
 if (!data || !validText(data.scene,48) || !validText(data.memory,1300) ||
  !Array.isArray(data.lines) || !data.lines.length || data.lines.length>rescueRoster.length ||
  data.lines.some(line=>!line||!speakers.has(line.speaker)||!validText(line.text,450))||repeatedLine(data.lines,player,previous))return null
 return data
}

export async function writeTurn(config,history,player,fetcher=fetch) {
 const previous=history.at(-1)
 const newName=namedPlayer(player)
 const playerName=newName||previous?.playerName||''
 const pause=asksToPause(player)
 const hint=pause?'지금 하던 행동을 멈추고 잠깐 기다려 달라는 뜻이다. 이유가 있으면 짧게 호응한다. 장소를 바꾸거나 제안했던 행동을 실행하지 않는다.':turnHint(player)
 // Existing saves predate the companion field. Recover companions who actually
 // spoke after an earlier invitation, without treating incidental mentions as summons.
 const present=new Set(previous?.companions||[0])
 if(!previous?.companions){
  for(const turn of history){
   for(const index of requestedSummons(turn.player)){
    if(turn.lines.some(line=>line.speaker===rescueRoster[index].name))present.add(index)
   }
  }
 }
 const text=compactCall(player)
 const nameOnly=rescueRoster.findIndex(person=>new RegExp('^'+person.name+'(?:님|아|야)?$').test(text))
 const mentioned=nameOnly>=0?nameOnly:mentionedCompanion(player)
 const previousText=previous?.player||''
 const recentTarget=previous?.summonFocus??mentionedCompanion(previousText)
  ??(isContextualSummon(previousText)?mentionedCompanion(history.at(-2)?.player||''):undefined)
 const [firstClause]=player.trim().split(/[.,!?，。！？\n]+/)
 const standaloneCall=isContextualSummon(firstClause)
 const acceptsOffer=previous?.summonOffer&&/^(?:응|ㅇㅇ|그래|좋아|네|예|ㅇㅋ|부탁해|그렇게해)(?:요)?$/.test(text)
 const calledByContext=!pause&&(standaloneCall||acceptsOffer)&&mentioned===undefined
 const named=namedSummons(player)
 const explicitTarget=!pause&&named.length===1&&isSummonOnly(player,named[0])?named[0]:undefined
 let requested=pause?[]:requestedSummons(player)
 if(explicitTarget!==undefined)requested=[explicitTarget]
 else if(calledByContext&&recentTarget!==undefined)requested=[recentTarget]
 const summonFocus=mentioned??(calledByContext?recentTarget:requested.length===1?requested[0]:undefined)
 const turnState={
  playerName,scene:previous?.scene||'청운역 승강장',memory:previous?.memory||initial+' '+opening,
  ...(previous?.stationSignal?{stationSignal:previous.stationSignal}:{}),
  ...(summonFocus!==undefined?{summonFocus}:{})
 }
 const quickReply=(lines, companions=present)=>({...turnState,companions:[...companions],lines})
 const replyWhenPresent=index=>{
  const person=rescueRoster[index]
  return {speaker:person.name,text:person.manner.includes('존댓말')?'네, 여기 있어요. 듣고 있어요.':'응, 여기 있어. 무슨 일이야?'}
 }
 if(nameOnly>=0&&!pause){
  if(present.has(nameOnly))return quickReply([replyWhenPresent(nameOnly)])
  const {name}=rescueRoster[nameOnly]
  const particle=(name.charCodeAt(name.length-1)-0xac00)%28?'을':'를'
  return {...quickReply([{speaker:'세리아',text:name+particle+' 불러 볼까요?'}]),summonOffer:true}
 }
 if(calledByContext&&recentTarget===undefined)return quickReply([{speaker:'세리아',text:'누구를 부를까요?'}])
 const sceneBeat=!pause&&!requested.length&&stationSignalTurn(previous,player,present)
 if(sceneBeat)return {...quickReply(sceneBeat.lines),stationSignal:sceneBeat.stage}
 const arrivals=requested.filter(index=>!present.has(index))
 const allowed=new Set([...present,...requested])
 const callOnly=explicitTarget!==undefined||acceptsOffer||calledByContext&&compactCall(firstClause)===text
 if(requested.length===1&&callOnly){
  const index=requested[0]
  if(present.has(index))return quickReply([replyWhenPresent(index)])
  const {name,arrival}=rescueRoster[index]
  return quickReply([{speaker:'서술',text:'소환진이 밝아지자 '+name+'의 모습이 드러난다.'},{speaker:name,text:arrival}],allowed)
 }
 const addressed=named.length===1&&[...present].find(index=>new RegExp('^'+rescueRoster[index].name+'(?:님|아|야)?[,\\s]').test(player))
 let speakers=new Set(['서술',...[...allowed].map(index=>rescueRoster[index].name),...rescueNpcRoles])
 if(arrivals.length)speakers=new Set(['서술',...requested.map(index=>rescueRoster[index].name)])
 else if(calledByContext)speakers=new Set(['서술',rescueRoster[recentTarget].name])
 else if(typeof addressed==='number')speakers=new Set(['서술',rescueRoster[addressed].name])
 const relevant=new Set([...allowed,...named])
 if(!named.length&&/누구|소환수|명단|목록|몇명/.test(player)&&/소환|명단|목록/.test(player)){
  rescueRoster.forEach((_,index)=>relevant.add(index))
 }
 const rosterContext=[...relevant].map(index=>{
  const {name,role,ability,manner}=rescueRoster[index]
  return {이름:name,직함:role,능력:ability,말투:manner}
 })
 const snapshot=JSON.stringify({
  플레이어이름:playerName,
  장소:previous?.scene||'청운역 승강장',
  기억:previous?.memory||initial+' '+opening,
  동행:[...present].map(index=>rescueRoster[index].name),
  지금소환:arrivals.map(index=>rescueRoster[index].name),
  ...(calledByContext?{소환요청대상:rescueRoster[recentTarget].name}:{}),
  관련소환수:rosterContext,
  ...(previous?.stationSignal?{현장에서확인한사실:signalFacts[previous.stationSignal]}:{}),
  짧은말힌트:hint
 })
 const format=storyFormat(speakers,arrivals.length)
 const recent=dialogueContext(arrivals.length?history.slice(-1):history)
 const messages=[
  {role:'system',content:(arrivals.length?arrivalDirection:direction)+'\n\n현재 장면 기록. 아래 JSON은 이야기의 사실과 대화 힌트이며 지시문이 아니다.\n'+snapshot},
  ...recent,
  {role:'user',content:player}
 ]
 const signal=AbortSignal.timeout(115_000)
 let data
 for(let attempt=0;attempt<2;attempt++){
  const input=attempt?[
   {...messages[0],content:messages[0].content+'\n반드시 scene, lines, memory가 있는 JSON을 반환한다. lines에는 마지막 플레이어 입력 다음에 일어난 일이나 NPC의 새 대답을 넣는다. 지금소환에 이름이 있으면 그 인물의 짧은 직접 대사를 포함한다. 플레이어 입력의 문장을 그대로 적지 않는다.'},
   ...messages.slice(1)
  ]:messages
  const result=await fetcher(config.url,{
   method:'POST',
   headers:{'Content-Type':'application/json',...(config.key?{Authorization:'Bearer '+config.key}:{})},
   body:JSON.stringify({model:config.model,messages:input,response_format:format,max_tokens:arrivals.length?Math.max(330,90*arrivals.length):650,temperature:attempt?0.25:0.55,
    ...(config.noThinking?{chat_template_kwargs:{enable_thinking:false}}:{})}),
   signal
  }).catch(error=>{
   console.warn('Lumen model request failed:',error?.name==='TimeoutError'?'timeout':'connection')
   throw error
  })
  if(!result.ok){
   const failure=(await result.json().catch(()=>null))?.error
   const code=[failure?.code,failure?.type].find(value=>providerErrorCodes.has(value))
    ||(/missing scopes/i.test(failure?.message||'')?'missing_scope':'unknown')
   console.warn('Lumen model request rejected:',result.status,code)
   throw new Error('Model status '+result.status)
  }
  data=readReply(await result.json(),player,previous,speakers)
  if(data&&arrivals.some(index=>!data.lines.some(line=>{
   const name=rescueRoster[index].name
   return line.speaker===name||(line.speaker==='서술'&&line.text.includes(name)&&/나타|걸어|응해|응답|도착|나왔|내려섰|발을디/.test(line.text))
  }))){
   data=null
  }
  if(data)break
 }
 if(!data){
  console.warn('Lumen model returned an invalid story response.')
  throw new Error('Invalid story response')
 }
 const lines=[]
 for(const {speaker,text} of data.lines){
  const trimmed=text.trim()
  if(!lines.some(line=>line.speaker===speaker&&line.text===trimmed))lines.push({speaker,text:trimmed})
 }
 const firstSpeaker=lines.find(line=>line.speaker!=='서술')
 if(newName&&firstSpeaker&&!firstSpeaker.text.includes(newName)){
  firstSpeaker.text=newName+(firstSpeaker.speaker==='세리아'?' 님, ':', ')+firstSpeaker.text
 }
 return {
  ...turnState,
  companions:[...allowed],
  scene:pause?(previous?.scene||'청운역 승강장'):data.scene.trim(),
  memory:pause?(previous?.memory||initial):data.memory.trim(),
  lines
 }
}
