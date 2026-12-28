import {once} from 'node:events'
import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {createStore} from '../server/store.mjs'
import {createApp} from '../server/http.mjs'
import {writeTurn} from '../server/story.mjs'

const store = createStore(':memory:')
const code = store.issue(2)
const stranger = store.issue(1)
let calls = 0
let release
const generate = (_,history,player) => {
 calls++
 if (player === '첫 턴') {
  assert.equal(history.length,0)
  return new Promise(resolve => {
   release=()=>resolve({scene:'대합실',memory:'소환사가 대합실로 이동함',lines:[{speaker:'세리아',text:'이곳이 대합실이에요.'}]})
  })
 }
 assert.equal(history.at(-1).memory,'소환사가 대합실로 이동함')
 if (player === '실패') throw new Error('private upstream details')
 return {scene:'대합실',memory:'두 턴 완료',lines:[{speaker:'세리아',text:'승객에게 이야기를 들어 볼까요?'}]}
}
const app=createApp({store,config:{model:'test'},generate})
app.listen(0,'127.0.0.1')
await once(app,'listening')
const origin='http://127.0.0.1:'+app.address().port+'/lumen/'
const request=async (name,body,access=code)=>{
 const response=await fetch(origin+'api/'+name,{
  headers:{Authorization:'Bearer '+access,'Content-Type':'application/json'},
  ...(body?{method:'POST',body:JSON.stringify(body)}:{})
 })
 return [response.status,await response.json()]
}
try{
 assert.match(await (await fetch(origin)).text(),/<meta name="lumen-ai" content="available">/)
 assert.equal((await fetch(origin+'server/index.mjs')).status,404)
 assert.equal((await request('story',null,'bad'))[0],401)
 assert.equal((await request('story'))[1].credits,2)
 const first={nonce:randomUUID(),player:'첫 턴'}
 const inFlight=request('turn',first)
 while(!release)await new Promise(resolve=>setTimeout(resolve,5))
 assert.equal((await request('turn',first))[0],409)
 assert.equal((await request('turn',{nonce:randomUUID(),player:'다른 턴'}))[0],409)
 assert.equal((await request('story'))[1].credits,2)
 release()
 const [ok,completed]=await inFlight
 assert.equal(ok,200)
 assert.equal(completed.credits,1)
 assert.equal(completed.turn.seq,1)
 assert.equal(completed.turn.memory,undefined)
 assert.deepEqual(await request('turn',first),[ok,completed])
 assert.equal(calls,1)
 assert.equal((await request('story',null,stranger))[1].turns.length,0)
 const [fail,problem]=await request('turn',{nonce:randomUUID(),player:'실패'})
 assert.equal(fail,502)
 assert(!problem.error.includes('private'))
 assert.equal((await request('story'))[1].credits,1)
 const last={nonce:randomUUID(),player:'두 번째 장면'}
 assert.equal((await request('turn',last))[1].credits,0)
 assert.equal((await request('turn',{nonce:randomUUID(),player:'잔액 없음'}))[0],402)
 assert.equal((await request('turn',last))[0],200)
 assert.equal(store.addCredits(code,5),5)
 const [status,resumed]=await request('story')
 assert.equal(status,200)
 assert.equal(resumed.credits,5)
 assert.equal(resumed.turns.length,2)
 assert.deepEqual((await request('story?before=2'))[1].turns.map(turn=>turn.seq),[1])
 const provider=async (url,{body})=>{
  const data=JSON.parse(body)
  assert.equal(data.response_format.type,'json_schema')
  assert.match(data.messages[0].content,/현재 장면 기록/)
  return new Response(JSON.stringify({choices:[{message:{content:JSON.stringify({scene:'지상',memory:'기억',lines:[{speaker:'서술',text:'바람이 분다.'}]})}}]}))
 }
 const named=await writeTurn({url:'https://example.invalid',model:'test'},[],'제 이름은 하늘이에요.',provider)
 assert.equal(named.scene,'지상')
 assert.equal(named.playerName,'하늘')
 const retained=await writeTurn({url:'https://example.invalid',model:'test'},[{player:'제 이름은 하늘이에요.',...named}],'출구를 둘러본다.',async (url,options)=>{
  const lines=JSON.parse(options.body).messages[0].content.split('\n')
  const prompt=JSON.parse(lines.at(-1))
  assert.equal(prompt.플레이어이름,'하늘')
  return provider(url,options)
 })
 assert.equal(retained.playerName,'하늘')
 const previous=[{
  player:'세리아, 선로도 막을 수 있어요?',
  scene:'청운역',
  memory:'세리아와 청운역 승강장에 있다.',
  lines:[{speaker:'세리아',text:'선로를 통째로 얼릴까요?'}]
 }]
 for (const [input,hint] of [
  ['ㄴㄴ','거절'],
  ['ㄴㄴ, 왼쪽만 막아줘 (무전기를 든다)','거절'],
  ['ㅇㅋ','동의'],
  ['ㅇㅋ 근데 잠깐 기달려. 무전기부터 꺼내줘','동의'],
  ['ㄹㅇ?','정말'],
  ['👋','인사'],
  ['왼쪽만 막아주고 (무전기를 든다)',''],
  ['그거 영어로도 얘기해줄수있어?',''],
 ]) {
  const check=async (url,options)=>{
   const request=JSON.parse(options.body)
   const [system,oldPlayer,oldReply,current]=request.messages
   const snapshot=JSON.parse(system.content.split('\n').at(-1))
   assert(snapshot.짧은말힌트.includes(hint))
   assert.equal(snapshot.장소,'청운역')
   assert.deepEqual(oldPlayer,{role:'user',content:previous[0].player})
   assert.deepEqual(oldReply,{role:'assistant',content:'세리아: 선로를 통째로 얼릴까요?'})
   assert.deepEqual(current,{role:'user',content:input})
   return provider(url,options)
  }
  await writeTurn({url:'https://example.invalid',model:'test'},previous,input,check)
 }
 let attempts=0
 await writeTurn({url:'https://example.invalid',model:'test'},[],'ㅎㅇ',async (url,options)=>{
  attempts++
  if(attempts===1)return new Response(JSON.stringify({choices:[{message:{content:'{"lines":[]}'}}]}))
  return provider(url,options)
 })
 assert.equal(attempts,2)
 let echoes=0
 await writeTurn({url:'https://example.invalid',model:'test'},previous,'왼쪽만 막아줘 (무전기를 든다)',async (url,options)=>{
  echoes++
  if(echoes===1)return new Response(JSON.stringify({choices:[{message:{content:JSON.stringify({
   scene:'청운역',memory:'승강장',lines:[{speaker:'세리아',text:'왼쪽만 막아줘. 무전기를 든다.'}]
  })}}]}))
  return provider(url,options)
 })
 assert.equal(echoes,2)
 const paused=await writeTurn({url:'https://example.invalid',model:'test'},previous,
  'ㅇㅋ 근데 잠깐 기달려 ㅋㅋ 나 신발끈',async (_,options)=>{
  const message=JSON.parse(options.body).messages[0].content
  assert.match(message,/잠깐 기다려 달라는 뜻/)
  return new Response(JSON.stringify({choices:[{message:{content:JSON.stringify({
   scene:'새 장면',memory:'새 기억',lines:[{speaker:'세리아',text:'신발끈 다 묶을 때까지 기다릴게요.'}]
  })}}]}))
 })
 assert.equal(paused.scene,previous[0].scene)
 assert.equal(paused.memory,previous[0].memory)
 assert.match(paused.lines[0].text,/신발끈.*기다릴게요/)
 const castResponse=(speaker,text)=>new Response(JSON.stringify({choices:[{message:{content:JSON.stringify({
  scene:'청운역',memory:'초동 구조 진행',lines:[{speaker,text}]
 })}}]}))
 let attemptsWithoutInvite=0
 await assert.rejects(writeTurn({url:'https://example.invalid',model:'test'},[],'리엘은 누구야?',async ()=>{
  attemptsWithoutInvite++
  return castResponse('리엘','저를 부르셨나요?')
 }))
 assert.equal(attemptsWithoutInvite,2)
 const summoned=await writeTurn({url:'https://example.invalid',model:'test'},[],'리엘을 소환해 줘',async (_,options)=>{
  const data=JSON.parse(options.body)
  const speakers=data.response_format.json_schema.schema.properties.lines.items.properties.speaker.enum
  assert(speakers.includes('리엘'))
  assert(speakers.includes('서술'))
  assert(!speakers.includes('카린'))
  return castResponse('리엘','부상자를 데려와 주세요.')
 })
 assert.deepEqual(summoned.companions,[0,3])
 const triage=await writeTurn({url:'https://example.invalid',model:'test'},previous,'그럼 승강장 쪽 한 분을 먼저 봐요. 리엘을 불러 치료를 부탁하고 싶어요. 저는 그분을 데리러 갈게요.',async (_,options)=>{
  const data=JSON.parse(options.body)
  const snapshot=JSON.parse(data.messages[0].content.split('\n').at(-1))
  assert.deepEqual(snapshot.지금소환,['리엘'])
  assert.equal(snapshot.관련소환수.find(person=>person.이름==='리엘').직함,'치유의 성녀')
  assert(data.response_format.json_schema.schema.properties.lines.items.properties.speaker.enum.includes('리엘'))
  return castResponse('리엘','승강장 끝에 먼저 가서 부상 상태를 확인할게요.')
 })
 assert.deepEqual(triage.companions,[0,3])
 const npc=await writeTurn({url:'https://example.invalid',model:'test'},[{player:'리엘을 소환해 줘',...summoned}],'역무원님, 들려요?',async (_,options)=>{
  const data=JSON.parse(options.body)
  assert.match(data.messages[0].content,/"동행":\["세리아","리엘"\]/)
  assert(data.response_format.json_schema.schema.properties.lines.items.properties.speaker.enum.includes('역무원'))
  return castResponse('역무원','예, 무전 잘 들립니다.')
 })
 assert.equal(npc.lines[0].speaker,'역무원')



 await assert.rejects(writeTurn({url:'https://example.invalid',model:'test'},[],'시험',async()=>new Response(JSON.stringify({choices:[{message:{content:'{}'}}]}))))
 console.log('AI response contract, credit accounting, duplicate requests, error recovery, session isolation and refill passed')
}finally{
 await new Promise(resolve=>app.close(resolve))
 store.close()
}
