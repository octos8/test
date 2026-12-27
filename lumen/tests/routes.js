const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path')
const assert=require('node:assert/strict')
const script=['stories.js','summoner.js'].map(file=>fs.readFileSync(path.join(__dirname,'..',file),'utf8')).join('\n')
const stories=vm.runInNewContext(script+'\nstories')
assert.equal(stories.length,8)
for(const s of stories){
 const reached=new Set()
 const paths=2**(s.steps.length-1)*s.ends.length
 for(let route=0;route<paths;route++){
  const log=[]
  const cast=new Set([0])
  for(const [turn,step] of s.steps.entries()){
   const last=turn===s.steps.length-1
   const choice=last?route%s.ends.length:(Math.floor(route/s.ends.length)>>turn)&1
   log.push({user:step[choice],choice})
   assert(step[choice])
   if(last)continue
   if(s.scene){
    const scene=s.scene(log)
    assert(scene.line && scene.event && s.cast[scene.speaker])
    if(scene.enter)cast.add(scene.speaker)
    assert.equal(cast.size,s.status(log).summoned)
    assert.equal(s.status(log).safe,log[2]?.choice===0||turn>=4)
   }else{
    assert(step[4+choice] && s.next[turn])
   }
  }
  const end=log.at(-1).choice
  reached.add(end)
  assert(s.ends[end])
  assert(s.outcomes?s.outcomes[end]:s.steps.at(-1)[4+end])
  if(s.status){
   assert.equal(cast.size,3)
   assert.equal(s.status(log).safe,true)
   assert.equal(s.status(log).mana,0)
   assert(s.finale[end][1].test(s.finale[end][0]))
  }
 }
 assert.equal(reached.size,s.ends.length)
 console.log(s.title,paths,'paths',reached.size,'endings')
}
