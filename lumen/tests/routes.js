const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path')
const assert=require('node:assert/strict')
const script=['stories.js','summoner.js','classics.js','fantasy.js','scenes.js'].map(file=>fs.readFileSync(path.join(__dirname,'..',file),'utf8')).join('\n')
const {stories,chatScene,sceneSheets,bookOptions,featured}=vm.runInNewContext(script+'\n;({stories,chatScene,sceneSheets,bookOptions,featured})')
assert.equal(featured,7)
assert.equal(stories.length,16)
assert.equal(stories.filter(s=>!s.original).length,12)
assert.equal(stories[8].slug,'holmes')
assert.equal(stories[12].slug,'delivery')
function checkBook(s){
 const endings=new Set()
 const illustrations=new Set()
 let paths=0
 function walk(log){
  const options=bookOptions(s,log)
  assert([2,3].includes(options.length))
  if(log.length<4)assert.equal(options.length,2)
  for(const [choice,[user,pattern,text]] of options.entries()){
   const branch=log.concat({choice,user})
   const turn=branch.length
   assert(pattern.test(user),user)
   assert(text && !text.includes('undefined'))
   const frame=chatScene(stories.indexOf(s),turn,choice)
   if(frame){
    const [sheet,index]=frame
    assert.equal(sheet,s.webnovel?'fantasy':'classics')
    assert.equal(index%4,s.column)
    assert(sceneSheets[sheet].labels[index])
    illustrations.add(index)
   }
   if(turn<s.steps.length)walk(branch)
   else{
    assert(s.ends[choice])
    endings.add(choice)
    paths++
   }
  }
 }
 walk([])
 assert.equal(chatScene(stories.indexOf(s),0)[1],s.column)
 assert.equal(illustrations.size,3)
 assert.equal(paths,36)
 assert.equal(endings.size,3)
 console.log(s.title,paths,'paths',endings.size,'endings')
}
for(const s of stories){
 if(s.unlock){checkBook(s);continue}
 const reached=new Set()
 const paths=2**(s.steps.length-1)*s.ends.length
 for(let route=0;route<paths;route++){
  const log=[]
  const cast=new Set([0])
  const frames=[]
  const checkFrame=(turn,choice,speaker)=>{
   const frame=chatScene(stories.indexOf(s),turn,choice,speaker)
   if(!frame)return
   const [sheet,index]=frame
   assert(sceneSheets[sheet].labels[index])
   frames.push(frame)
  }
  checkFrame(0)
  for(const [turn,step] of s.steps.entries()){
   const last=turn===s.steps.length-1
   const choice=last?route%s.ends.length:(Math.floor(route/s.ends.length)>>turn)&1
   log.push({user:step[choice],choice})
   assert(step[choice])
   if(last){checkFrame(turn+1,choice);continue}
   if(s.scene){
    const scene=s.scene(log)
    checkFrame(turn+1,choice,scene.speaker)
    if(scene.enter)assert.equal(frames.at(-1)[1]%3,scene.speaker)
    assert(scene.line && scene.event && s.cast[scene.speaker])
    if(scene.enter)cast.add(scene.speaker)
    assert.equal(cast.size,s.status(log).summoned)
    assert.equal(s.status(log).safe,log[2]?.choice===0||turn>=4)
   }else{
    checkFrame(turn+1,choice)
    assert(step[4+choice] && s.next[turn])
   }
  }
  const end=log.at(-1).choice
  assert.equal(frames.length,s.cast?7:1)
  if(s.cast)assert.deepEqual([...frames.at(-1)],['quest',4+end])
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
