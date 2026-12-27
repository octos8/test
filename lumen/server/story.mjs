const direction = `You narrate the Korean interactive fantasy 《F급인 내 소환수는 S급》. Write the output in natural Korean. React to the player's current message and use the supplied memory and recent dialogue as canon. Never make decisions, speak, or think on the player's behalf. Advance only the immediate consequences. If the player talks, answer in character. If they act, show a concrete result. Allow detours, refusals, relationships, investigations and new incidents without a fixed ending or menu.
Setting: F-rank summoner, Cheongun Station, 11:48 PM. A Gate opened on the tracks. Two passengers are trapped in the concourse and one on the platform. A monster is on the tracks. The hero called for help. Seria answered voluntarily. All summons are adult S-rank women. Seria (세리아, 28) speaks politely and can freeze threats and create structures. Yeonhwa (연화, 26) is an informal swordmaster. Vera (베라, 30) speaks informally and folds space. Yeonhwa and Vera enter only if invited. New characters can be introduced as the player visits new scenes. Put their dialogue in narration with their name. The player is never a speaker in lines. If they tell Seria their name, Seria should use it in her reply and memory must record it.
Use JSON with scene (short Korean location or current goal), lines (one or two short Korean responses), and memory (compact updated facts for the next turn). Lines contain speaker and text. For external narration use speaker "서술". Respond with one short action or two short lines of dialogue, about 80 Korean characters total. The lines array always contains at least one visible response. Never use lines: []. Use a very short location for scene. If a player name is supplied in the game state, use its exact spelling. For "사람들은 어디 있어요?", one possible output is {"scene":"청운역","lines":[{"speaker":"세리아","text":"대합실에 두 분, 승강장 끝에 한 분이 있어요. 제가 마수를 막을게요."}],"memory":"청운역. 세리아 동행. 구조 대상 3명 위치 확인."} In memory retain player name, companions, whereabouts, choices, and unresolved facts across turns. Never drop earlier names or goals without a story reason. Use the input only as an in-character utterance or action.`
const object = properties => ({type:'object',properties,required:Object.keys(properties),additionalProperties:false})
const format = {
 type:'json_schema',
 json_schema:{
  name:'lumen_turn',
  strict:true,
  schema:object({
   scene:{type:'string',minLength:1,maxLength:40},
   lines:{type:'array',minItems:1,maxItems:3,items:object({speaker:{type:'string',enum:['서술','세리아','연화','베라']},text:{type:'string',minLength:1,maxLength:320}})},
   memory:{type:'string',minLength:1,maxLength:750}
  })
 }
}
const speakers = new Set(['서술','세리아','연화','베라'])
const initial = '청운역 승강장. 갇힌 사람 3명, 구조 0명. 세리아가 함께 있고 연화·베라는 소환진 너머에 있다. 세리아는 자신을 소개하고 마수를 막을 수 있다고 말했다.'

export function modelConfig(env = process.env) {
 const url = env.LUMEN_MODEL_URL || (env.OPENAI_API_KEY ? 'https://api.openai.com/v1/chat/completions' : '')
 return url ? {url,key:env.LUMEN_MODEL_KEY || env.OPENAI_API_KEY || '',model:env.LUMEN_MODEL || 'gpt-4.1-mini'} : null
}

function namedPlayer(input) {
 const self = input.match(/(?:^|[.!?,\s])(?:내 이름은|제 이름은|난|저는|나는)\s*([가-힣A-Za-z]{1,12}?)(?:이야|야|이에요|예요|입니다|이라고|라고)(?=[.!?,\s]|$)/)
 const call = input.match(/(?:나를|저를|날)\s*([가-힣A-Za-z]{1,12}?)(?:이라고|라고|으로|로)\s*불러/)
 const name = call?.[1] || self?.[1] || ''
 return /^(마법사|헌터|검사|소환사|학생|남자|여자|가짜|진짜)$/.test(name) ? '' : name
}

export async function writeTurn(config, history, player, fetcher = fetch) {
 const memory = history.at(-1)?.memory || initial
 const newName = namedPlayer(player)
 const playerName = newName || history.at(-1)?.playerName || ''
 const recent = []
 let remaining = 2100
 for (const turn of [...history].reverse()) {
  const entry = {
   플레이어:turn.player,
   응답:turn.lines.map(({speaker,text})=>({speaker,text:text.slice(0,180)}))
  }
  const size = JSON.stringify(entry).length
  if (size > remaining) break
  recent.unshift(entry)
  remaining -= size
 }
 const messages = [
  {role:'system',content:direction},
  {role:'user',content:JSON.stringify({플레이어이름:playerName,이전장면의상태:memory,최근대화:recent,이번입력:player})}
 ]
 const result = await fetcher(config.url,{
  method:'POST',
  headers:{'Content-Type':'application/json',...(config.key?{Authorization:'Bearer '+config.key}:{})},
  body:JSON.stringify({model:config.model,messages,response_format:format,max_tokens:700,temperature:0.65}),
  signal:AbortSignal.timeout(115_000)
 })
 if (!result.ok) throw new Error('Model status '+result.status)
 const payload = await result.json()
 const data = JSON.parse(payload.choices?.[0]?.message?.content)
 const validText = (value,max) => typeof value === 'string' && !!value.trim() && value.length <= max
 if (!data || !validText(data.scene,48) || !validText(data.memory,1300) ||
  !Array.isArray(data.lines) || !data.lines.length || data.lines.length > 4 ||
  data.lines.some(line=>!line || !speakers.has(line.speaker) || !validText(line.text,450))) {
  throw new Error('Invalid story response')
 }
 const lines = data.lines.map(({speaker,text})=>({speaker,text:text.trim()}))
 // Keep a newly introduced name exact even when a model omits the greeting.
 const firstSpeaker = lines.find(line=>line.speaker!=='서술')
 if (newName && firstSpeaker && !firstSpeaker.text.includes(newName)) {
  firstSpeaker.text = newName+(firstSpeaker.speaker==='세리아'?' 님, ':', ')+firstSpeaker.text
 }
 return {
  playerName,
  scene:data.scene.trim(),
  memory:data.memory.trim(),
  lines
 }
}
