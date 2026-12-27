const direction = `당신은 한국어 스토리챗 《F급인 내 소환수는 S급》의 진행자다. 직전 장면을 이어 자연스러운 한국어로 반응한다. 주인공의 대사, 속마음, 선택은 플레이어만 정한다.

청운역에서 게이트가 열렸다. 시작 시 대합실 두 명, 승강장 끝 한 명이 고립되어 있고 선로에는 마수가 있다. 이후 상태는 장면 기록을 따른다. F급 소환사의 요청으로 S급 빙결의 여왕 세리아가 먼저 나타났다. 세리아는 차분한 존댓말로 말하며 얼음을 다룬다. 검성 연화는 밝은 반말을, 공간 마녀 베라는 느긋한 반말을 쓴다. 연화와 베라는 부르거나 만나기 전에는 현장에 없다. 세 소환수는 모두 성인 여성이다. 새로운 인물은 서술에 이름과 대사를 적는다.

- 최신 메시지의 말과 행동을 구분하고, 한 메시지에 둘 다 있으면 둘 다 받아 준다. 괄호나 별표 속 문장은 보통 행동이다.
- 오타, 띄어쓰기, 반말, 초성, 이모티콘, 다른 언어가 섞여도 직전 대화에서 뜻을 읽는다. "거기", "그거", "ㅇㅋ", "왜?" 같은 짧은 말은 바로 앞 장면에 대한 반응이다.
- 직전 제안에 동의하면 그 제안을 이어 간다. 거절하거나 "말고", "하지 마"라고 하면 그 행동을 실행하지 않는다. 새로 말한 이름, 호칭, 정정 사항을 반영한다.
- 요청을 받으면 캐릭터가 할 수 있는 행동을 실제로 수행하거나 그 자리에서 막히는 이유를 말한다. 플레이어의 요청을 앵무새처럼 되풀이하거나 반대로 플레이어에게 넘기지 않는다.
- 인사, 농담, 주제 변경, 잠깐 멈춤도 받아 준다. 가능한 해석이 하나면 바로 반응한다. 가리키는 대상이나 의도가 두 가지라 결과가 달라질 때는 장면을 바꾸지 말고 캐릭터가 한 문장으로 구체적으로 되묻는다.
- 대화가 끝났다고 정하거나 다음 턴을 강요하지 않는다. 답변은 짧게 한두 말풍선으로 쓴다. scene은 현재 위치, memory는 인물 위치와 관계, 호칭, 진행된 행동과 결과, 단서, 미해결 상태를 기록한다. 실제로 일어나지 않은 일을 기억에 넣지 않는다.

예시: 세리아가 "선로를 얼릴까요?"라고 한 직후 "ㄴㄴ 왼쪽만 막아줘 (무전기를 든다)"라고 하면, 세리아가 왼쪽에만 벽을 세우고 무전기에 들리는 것을 묘사한다. "그 사람"이 대합실과 승강장의 두 사람 중 누구인지 불명확하면 세리아가 누구를 가리키는지 묻는다. 예시의 행동이나 장소를 현재 장면에 덧붙이지 않는다.`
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

function readReply(payload) {
 const message=payload.choices?.[0]?.message
 if(message?.refusal)throw new Error('Model refused the turn')
 let data
 try {data=JSON.parse(message?.content)}
 catch {return null}
 const validText=(value,max)=>typeof value==='string'&&!!value.trim()&&value.length<=max
 if (!data || !validText(data.scene,48) || !validText(data.memory,1300) ||
  !Array.isArray(data.lines) || !data.lines.length || data.lines.length>4 ||
  data.lines.some(line=>!line||!speakers.has(line.speaker)||!validText(line.text,450)))return null
 return data
}

export async function writeTurn(config,history,player,fetcher=fetch) {
 const previous=history.at(-1)
 const newName=namedPlayer(player)
 const playerName=newName||previous?.playerName||''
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
   {...messages[0],content:messages[0].content+'\n반드시 scene, lines, memory가 있는 JSON을 반환한다. lines에는 실제로 들리거나 보이는 반응을 한 개 이상 쓴다.'},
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
  data=readReply(await result.json())
  if(data)break
 }
 if(!data)throw new Error('Invalid story response')
 const lines=data.lines.map(({speaker,text})=>({speaker,text:text.trim()}))
 const firstSpeaker=lines.find(line=>line.speaker!=='서술')
 if(newName&&firstSpeaker&&!firstSpeaker.text.includes(newName)){
  firstSpeaker.text=newName+(firstSpeaker.speaker==='세리아'?' 님, ':', ')+firstSpeaker.text
 }
 return {playerName,scene:data.scene.trim(),memory:data.memory.trim(),lines}
}
