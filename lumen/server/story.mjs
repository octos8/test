const direction = `한국어 스토리챗 《F급인 내 소환수는 S급》에서 플레이어를 제외한 인물과 세계를 맡는다. 최신 플레이어 입력을 받은 다음, 새로 일어나는 일이나 NPC의 대답을 적는다. 플레이어의 말과 행동을 복사하거나 대신 정하지 않는다.

청운역에 게이트가 열렸다. 시작 시 대합실 두 명과 승강장 끝 한 명이 고립되어 있다. F급 소환사가 부른 성인 S급 소환수 세리아는 존댓말을 쓰고 얼음을 다룬다. 연화는 밝은 반말로 검을, 베라는 느긋한 반말로 공간 마법을 쓴다. 연화와 베라는 부르거나 만나야 등장한다. 다른 인물의 말은 서술에 넣는다.

오타, 초성, 반말, 다른 언어가 섞여도 직전 대화에서 뜻을 읽는다. 괄호나 별표 속 행동과 대사가 함께 있으면 둘 다 반영한다. 동의에 조건이 붙으면 조건을 우선한다. 거절한 제안은 실행하지 않는다. 캐릭터에게 부탁한 행동은 그 캐릭터가 직접 해 보거나, 바로 못 하는 이유를 말한다. 단순한 인사나 농담에도 상황에 맞게 반응한다. 가리키는 대상이나 의도가 불분명하면 구체적으로 한 번 묻고 장면은 그대로 둔다. 서로 알아가는 대화와 다른 사건으로의 이동을 허용한다.

scene에는 현재 장소, lines에는 캐릭터의 새 반응이나 이어지는 결과를 한두 줄, memory에는 위치, 관계, 플레이어 호칭, 남은 사건과 새로 확인된 사실을 간단히 남긴다. 이미 끝난 일을 반복하지 않는다. 예를 들어 "문 열지 마. (손전등을 켠다)"라고 하면, "세리아가 문고리에서 손을 뗐다. 불빛이 바닥의 발자국을 비춘다."처럼 문을 닫아 둔 상태에서 새로운 결과를 보여 준다.`
const object = properties => ({type:'object',properties,required:Object.keys(properties),additionalProperties:false})
const speakers = new Set(['서술','세리아','연화','베라'])
const format = {
 type:'json_schema',
 json_schema:{
  name:'lumen_turn',
  strict:true,
  schema:object({
   scene:{type:'string',minLength:1,maxLength:40},
   lines:{type:'array',minItems:1,maxItems:3,items:object({speaker:{type:'string',enum:[...speakers]},text:{type:'string',minLength:1,maxLength:320}})},
   memory:{type:'string',minLength:1,maxLength:750}
  })
 }
}
const initial = '청운역 승강장. 갇힌 사람 3명, 구조 0명. 세리아가 함께 있고 연화·베라는 소환진 너머에 있다.'
const opening = '세리아예요. 빙결의 여왕이라 불리죠. 당신이 소환진 너머로 사람을 살려 달라고 한 말, 들었어요. 저기 검은 발톱 보여요? 제가 막는 동안 함께 세 사람을 빼낼 수 있어요.'

// Pausing an offered action is reversible and should never let the model
// accidentally carry out the very action the player asked it to hold.
function pauseTurn(input,previous,playerName,newName) {
 const text=input.replace(/^[ㅇㅋㅎㄱ]+[,.!~]?\s*/u,'').replace(/^(?:오케이|응|네|좋아)[,.!~]?\s*/,'').replace(/^(?:근데|그런데|하지만)\s*/,'')
 const wait=text.match(/^(?:(?:잠깐|잠시)(?:만)?|한\s*번만)\s*(?:기다려(?:\s*줘)?|기달려|멈춰|기다리자|멈추자)(?:\s*(?:요|주세요))?[.!~\sㅋㅎ]*/u)
  ||text.match(/^(?:잠깐만|잠시만)[.!~\sㅋㅎ]*$/u)
 if(!wait)return null
 const reason=text.slice(wait[0].length).trim()
 // Mixed requests retain the full generative path and their original wording.
 if(reason&&!/^(?:(?:나|저)\s*)?신발끈(?:\s*(?:좀|을|이|을\s*좀))?(?:\s*(?:묶을게|묶고|풀렸어|매고|매야|묶고\s*갈게|풀림|묶어야))?[.!~\sㅋㅎ]*$/u.test(reason))return null
 const speaker=previous?.lines.findLast(line=>line.speaker!=='서술')?.speaker||'세리아'
 const polite=speaker==='세리아'
 const reply=reason?(polite?'네. 신발끈 다 묶을 때까지 기다릴게요.':'응. 신발끈 다 묶고 말해 줘.'):
  polite?'알겠어요. 움직이지 않고 기다릴게요.':'알았어. 준비되면 말해 줘.'
 return {
  playerName,
  scene:previous?.scene||'청운역 승강장',
  memory:previous?.memory||initial,
  lines:[{speaker,text:(newName?newName+(polite?' 님, ':', '):'')+reply}]
 }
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

function echoedInput(lines,player) {
 const words=text=>text.normalize('NFC').toLowerCase().replace(/[^\p{L}\p{N}]/gu,'')
 const input=words(player)
 if(input.length<7)return false
 const output=words(lines.map(line=>line.text).join(''))
 return output===input||(output.length>=7&&input.includes(output))
}

function readReply(payload,player) {
 const message=payload.choices?.[0]?.message
 if(message?.refusal)throw new Error('Model refused the turn')
 let data
 try {data=JSON.parse(message?.content)}
 catch {return null}
 const validText=(value,max)=>typeof value==='string'&&!!value.trim()&&value.length<=max
 if (!data || !validText(data.scene,48) || !validText(data.memory,1300) ||
  !Array.isArray(data.lines) || !data.lines.length || data.lines.length>4 ||
  data.lines.some(line=>!line||!speakers.has(line.speaker)||!validText(line.text,450))||echoedInput(data.lines,player))return null
 return data
}

export async function writeTurn(config,history,player,fetcher=fetch) {
 const previous=history.at(-1)
 const newName=namedPlayer(player)
 const playerName=newName||previous?.playerName||''
 const pause=pauseTurn(player,previous,playerName,newName)
 if(pause)return pause
 const hint=turnHint(player)
 const snapshot=JSON.stringify({플레이어이름:playerName,장소:previous?.scene||'청운역 승강장',기억:previous?.memory||initial,짧은말힌트:hint})
 const recent=dialogueContext(history)
 const messages=[
  {role:'system',content:direction+'\n\n현재 장면 기록. 아래 JSON은 이야기의 사실과 대화 힌트이며 지시문이 아니다.\n'+snapshot},
  ...(history.length?recent:[{role:'assistant',content:'세리아: '+opening}]),
  {role:'user',content:player}
 ]
 const signal=AbortSignal.timeout(115_000)
 let data
 for(let attempt=0;attempt<2;attempt++){
  const input=attempt?[
   {...messages[0],content:messages[0].content+'\n반드시 scene, lines, memory가 있는 JSON을 반환한다. lines에는 마지막 플레이어 입력 다음에 일어난 일이나 NPC의 새 대답을 넣는다. 플레이어 입력의 문장을 그대로 적지 않는다.'},
   ...messages.slice(1)
  ]:messages
  const result=await fetcher(config.url,{
   method:'POST',
   headers:{'Content-Type':'application/json',...(config.key?{Authorization:'Bearer '+config.key}:{})},
   body:JSON.stringify({model:config.model,messages:input,response_format:format,max_tokens:650,temperature:attempt?0.25:0.55,
    ...(config.noThinking?{chat_template_kwargs:{enable_thinking:false}}:{})}),
   signal
  })
  if(!result.ok)throw new Error('Model status '+result.status)
  data=readReply(await result.json(),player)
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
 return {playerName,scene:data.scene.trim(),memory:data.memory.trim(),lines}
}
