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
  assert.match(data.messages[1].content,/이전장면의상태/)
  return new Response(JSON.stringify({choices:[{message:{content:JSON.stringify({scene:'지상',memory:'기억',lines:[{speaker:'서술',text:'바람이 분다.'}]})}}]}))
 }
 const named=await writeTurn({url:'https://example.invalid',model:'test'},[],'제 이름은 하늘이에요.',provider)
 assert.equal(named.scene,'지상')
 assert.equal(named.playerName,'하늘')
 const retained=await writeTurn({url:'https://example.invalid',model:'test'},[{player:'제 이름은 하늘이에요.',...named}],'출구를 둘러본다.',async (url,options)=>{
  const prompt=JSON.parse(JSON.parse(options.body).messages[1].content)
  assert.equal(prompt.플레이어이름,'하늘')
  return provider(url,options)
 })
 assert.equal(retained.playerName,'하늘')
 await assert.rejects(writeTurn({url:'https://example.invalid',model:'test'},[],'시험',async()=>new Response(JSON.stringify({choices:[{message:{content:'{}'}}]}))))
 console.log('AI response contract, credit accounting, duplicate requests, error recovery, session isolation and refill passed')
}finally{
 await new Promise(resolve=>app.close(resolve))
 store.close()
}
