const assert=require('node:assert/strict')
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path')
const code=['stories','summoner','classics','fantasy','season','episodes','dialogues','talk']
 .map(name=>fs.readFileSync(path.join(__dirname,'..',name+'.js'),'utf8')).join('\n')
const {stories,seasons,lengthOf,conversations,conversationAt,talkOptions,rememberLine}=
 vm.runInNewContext(code+'\n;({stories,seasons,lengthOf,conversations,conversationAt,talkOptions,rememberLine})')
const replies=new Set()
let orders=0
for(const [id,s] of stories.entries()){
 const data=conversations[id]
 if(!seasons[id]){
  assert(!data)
  continue
 }
 assert(data.memory.length>10)
 assert.equal(data.count,56)
 assert.equal(Object.keys(data.scenes).length,13)
 const log={turn:0,history:[]}
 const first=s.steps.length
 for(;log.turn<=lengthOf(id);log.turn++){
  const extra=log.turn===lengthOf(id)
  const beat=conversationAt(id,log)
  if(extra){
   assert(!beat.active)
   log.extraOpen=true
  }
  if(!beat.scene){
   assert(!beat.active&&!extra)
   continue
  }
  assert.notEqual(log.turn,first)
  assert.equal(beat.scene.length,extra?8:4)
  assert.equal(new Set(beat.scene.map(m=>m.label)).size,beat.scene.length)
  for(const {label,reply} of beat.scene){
   assert(label.trim().length>1&&reply.trim().length>5)
   assert.equal(label,label.trim())
   assert.equal(reply,reply.trim())
   if(s.cast)assert.match(reply,/^[012][^0-9]/)
   const text=s.cast?reply.slice(1):reply
   assert(!replies.has(text),text)
   replies.add(text)
  }
  if(!extra){
   log.focus=log.turn
   assert(!conversationAt(id,log).active)
   delete log.focus
  }
  // Walk every interleaving of the independent question / follow-up pairs.
  function walk(){
   const info=conversationAt(id,log)
   if(!info.active){
    assert.equal(info.past.length,beat.scene.length)
    orders++
    return
   }
   const options=talkOptions(info)
   const prev=info.past.at(-1)
   if(prev&&prev.index%2===0)assert.equal(options[0][2],prev.index+1)
   for(const [label,,index] of options){
    assert(!info.past.some(m=>m.index===index))
    if(index%2)assert(info.past.some(m=>m.index===index-1))
    rememberLine(log,index,label)
    walk()
    log.talks[log.turn].pop()
   }
  }
  walk()
  while(conversationAt(id,log).active){
   const [label,,index]=talkOptions(conversationAt(id,log))[0]
   rememberLine(log,index,label)
   const restored=JSON.parse(JSON.stringify(log))
   assert.deepEqual(conversationAt(id,restored).available,conversationAt(id,log).available)
  }
 }
 assert.equal(log.history.length,0)
 const n=Object.values(log.talks).flat().length
 assert.equal(n,56)
 console.log(s.title,n+lengthOf(id),'turns')
}
assert.equal(replies.size,672)
console.log(replies.size,'unique replies,',orders,'within-scene orderings')
