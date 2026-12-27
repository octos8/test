const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path')
const assert=require('node:assert/strict')
const script=['stories.js','summoner.js'].map(file=>fs.readFileSync(path.join(__dirname,'..',file),'utf8')).join('\n')
const stories=vm.runInNewContext(script+'\nstories')
assert.equal(stories.length,8)
for(const s of stories){
 const reached=new Set()
 for(let mask=0;mask<2**s.steps.length;mask++){
  const log=[]
  for(const [turn,step] of s.steps.entries()){
   const choice=(mask>>turn)&1
   log.push({user:step[choice],choice})
   assert(step[choice])
   if(turn<s.steps.length-1){
    assert(step[4+choice])
    assert(s.after?s.after(log):s.next[turn])
   }
  }
  const end=s.ending?s.ending(log):log.at(-1).choice
  reached.add(end)
  assert(s.ends[end])
  assert(s.outcomes?s.outcomes[end]:s.steps.at(-1)[4+end])
  if(s.status){
   const stats=s.status(log)
   assert.equal(stats.safe,true)
   assert.equal(stats.mana,0)
   assert.equal(stats.trust,log.slice(0,5).filter(t=>!t.choice).length)
  }
 }
 assert.equal(reached.size,s.ends.length)
 console.log(s.title,2**s.steps.length,'paths',reached.size,'endings')
}
