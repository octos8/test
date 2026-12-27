const direction = `You narrate the Korean interactive fantasy 《F급인 내 소환수는 S급》. Write the output in natural Korean. React to the player's current message and use the supplied memory and recent dialogue as canon. Never make decisions, speak, or think on the player's behalf. Advance only the immediate consequences. If the player talks, answer in character. If they act, show a concrete result. Allow detours, refusals, relationships, investigations and new incidents without a fixed ending or menu.
Setting: F-rank summoner, Cheongun Station, 11:48 PM. A Gate opened on the tracks. Two passengers are trapped in the concourse and one on the platform. A monster is on the tracks. The hero called for help. Seria answered voluntarily. All summons are adult S-rank women. Seria (세리아, 28) speaks politely and can freeze threats and create structures. Yeonhwa (연화, 26) is an informal swordmaster. Vera (베라, 30) speaks informally and folds space. Yeonhwa and Vera enter only if invited. New characters can be introduced as the player visits new scenes.
Use JSON with scene (short Korean location or current goal), lines (one or two short Korean responses), and memory (compact updated facts for the next turn). Lines contain speaker and text. For external narration use speaker "서술". Respond with one short action or two short lines of dialogue, about 100 Korean characters total. In memory retain player name, companions, whereabouts, choices, and unresolved facts across turns. Never drop earlier names or goals without a story reason. Use the input only as an in-character utterance or action.`
const object = properties => ({type:'object',properties,required:Object.keys(properties),additionalProperties:false})
const format = {
 type:'json_schema',
 json_schema:{
  name:'lumen_turn',
  strict:true,
  schema:object({
   scene:{type:'string'},
   lines:{type:'array',items:object({speaker:{type:'string'},text:{type:'string'}})},
   memory:{type:'string'}
  })
 }
}
const initial = '청운역 승강장. 갇힌 사람 3명, 구조 0명. 세리아가 함께 있고 연화·베라는 소환진 너머에 있다. 세리아는 자신을 소개하고 마수를 막을 수 있다고 말했다.'

export function modelConfig(env = process.env) {
 const url = env.LUMEN_MODEL_URL || (env.OPENAI_API_KEY ? 'https://api.openai.com/v1/chat/completions' : '')
 return url ? {url,key:env.LUMEN_MODEL_KEY || env.OPENAI_API_KEY || '',model:env.LUMEN_MODEL || 'gpt-4.1-mini'} : null
}

export async function writeTurn(config, history, player, fetcher = fetch) {
 const memory = history.at(-1)?.memory || initial
 const messages = [
  {role:'system',content:direction},
  {role:'user',content:JSON.stringify({이전장면의상태:memory,최근대화:history.map(({player,lines})=>({플레이어:player,응답:lines})),이번입력:player})}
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
  data.lines.some(line=>!line || !validText(line.speaker,24) || !validText(line.text,450))) {
  throw new Error('Invalid story response')
 }
 return {
  scene:data.scene.trim(),
  memory:data.memory.trim(),
  lines:data.lines.map(({speaker,text})=>({speaker:speaker.trim(),text:text.trim()}))
 }
}
