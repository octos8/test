import roster from '../roster.js'

const {rescueRoster,requestedSummons,namedSummons,rescueNpcRoles}=roster
const direction = `한국어 스토리챗 《F급인 내 소환수는 S급》에서 플레이어를 제외한 인물과 세계를 맡는다. 최신 플레이어 입력을 받은 다음, 새로 일어나는 일이나 NPC의 대답을 적는다. 플레이어의 말과 행동을 복사하거나 대신 정하지 않는다.

청운역에 게이트가 열렸다. 시작 시 대합실 두 명과 승강장 끝 한 명이 고립되어 있다. 소환수는 모두 성인 S급 여성이고 스스로 소환에 응한다. 현장에 있는 소환수만 대사한다. 새 소환 요청이 분명하면 해당 인물이 모습을 드러내고 자기 말투로 인사한다. 이름만 묻는다면 역할과 능력을 알려준다. 역무원, 구조대원, 승객 등 상황에 맞는 조연은 조연 역할을 화자로 써서 짧게 대화시킨다.

오타, 초성, 반말, 다른 언어가 섞여도 직전 대화에서 뜻을 읽는다. 괄호나 별표 속 행동과 대사가 함께 있으면 둘 다 반영한다. 동의에 조건이 붙으면 조건을 우선한다. 거절한 제안은 실행하지 않는다. 캐릭터에게 부탁한 행동은 그 캐릭터가 직접 해 보거나, 바로 못 하는 이유를 말한다. 단순한 인사나 농담에도 상황에 맞게 반응한다. 가리키는 대상이나 의도가 불분명하면 구체적으로 한 번 묻고 장면은 그대로 둔다. 서로 알아가는 대화와 다른 사건으로의 이동을 허용한다.

장소나 인원을 물으면 장면 기록의 장소와 인원을 첫 대사에서 바로 답한다. 아직 구조하지 않았다면 대합실 두 명과 승강장 끝 한 명이 그대로 있다. 명단에 적힌 능력과 직함은 각 인물에 고정돼 있다. 세리아만 빙결의 여왕이고 리엘은 부상자를 치료하는 치유의 성녀다. 플레이어가 부르지 않은 조연을 갑자기 대화에 끼워 넣지 않는다.

scene에는 현재 장소, lines에는 캐릭터의 새 반응이나 이어지는 결과를 한두 줄, memory에는 위치, 관계, 플레이어 호칭, 남은 사건과 새로 확인된 사실을 간단히 남긴다. 이미 끝난 일을 반복하지 않는다. 첫 턴에서는 인사를 끝낸 뒤이므로 세리아가 자신을 다시 소개하지 않는다.`
const object = properties => ({type:'object',properties,required:Object.keys(properties),additionalProperties:false})
const arrivalDirection = `한국어 스토리챗 《F급인 내 소환수는 S급》의 소환 장면을 이어 쓴다. 지금소환에 적힌 이름이 요청에 응해 현장에 도착한다. lines에 새 소환수의 짧은 직접 대사를 반드시 넣는다. 관련소환수에서 그 이름과 일치하는 한 사람의 직함, 말투, 능력을 가져온다. 리엘은 부상자를 치료하는 치유의 성녀다. 추가 부탁이 있으면 소환수가 직접 수행하고, 플레이어가 하겠다고 한 행동은 플레이어에게 남겨 둔다. 이미 진행 중인 목표와 장소를 바꾸지 않는다. memory에는 기존의 중요한 사실, 도착한 소환수, 새로 한 일을 짧게 남긴다.`
const storyFormat = (speakers,arrivals) => ({
 type:'json_schema',
 json_schema:{
  name:'lumen_turn',
  strict:true,
  schema:object({
   scene:{type:'string',minLength:1,maxLength:40},
   lines:{type:'array',minItems:1,maxItems:arrivals?Math.max(2,arrivals):3,items:object({speaker:{type:'string',enum:[...speakers]},text:{type:'string',minLength:1,maxLength:arrivals?105:320}})},
   memory:{type:'string',minLength:1,maxLength:arrivals?220:750}
  })
 }
})
const initial = '청운역 승강장. 구조 0명. 역무원이 대합실에 두 명, 승강장 끝에 한 명이 갇혔다고 알렸다. 선로에는 마수가 있고 지상 셔터는 잠겨 있다. 처음부터 동행한 소환수는 세리아다.'
const opening = '세리아가 이미 자신을 소개하고, 세 명을 함께 구하자고 제안했다.'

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
 const requested=pause?[]:requestedSummons(player)
 const named=namedSummons(player)
 const arrivals=requested.filter(index=>!present.has(index))
 const allowed=new Set([...present,...requested])
 const speakers=arrivals.length
  ?new Set(['서술',...requested.map(index=>rescueRoster[index].name)])
  :new Set(['서술',...[...allowed].map(index=>rescueRoster[index].name),...rescueNpcRoles])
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
  관련소환수:rosterContext,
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
  })
  if(!result.ok)throw new Error('Model status '+result.status)
  data=readReply(await result.json(),player,previous,speakers)
  if(data&&arrivals.some(index=>!data.lines.some(line=>{
   const name=rescueRoster[index].name
   return line.speaker===name||(line.speaker==='서술'&&line.text.includes(name)&&/나타|걸어|응해|응답|도착|나왔|내려섰|발을디/.test(line.text))
  }))){
   data=null
  }
  if(data)break
 }
 if(!data)throw new Error('Invalid story response')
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
  playerName,
  companions:[...allowed],
  scene:pause?(previous?.scene||'청운역 승강장'):data.scene.trim(),
  memory:pause?(previous?.memory||initial):data.memory.trim(),
  lines
 }
}
