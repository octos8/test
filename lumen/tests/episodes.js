const assert=require('node:assert/strict')
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path')
const code=['stories','summoner','classics','fantasy','scenes','season'].map(name=>fs.readFileSync(path.join(__dirname,'..',name+'.js'),'utf8')).join('\n')
const {stories,seasons,seasonState,episodeAt,lengthOf,progressLabel,sceneSheets}=vm.runInNewContext(code+'\n;({stories,seasons,seasonState,episodeAt,lengthOf,progressLabel,sceneSheets})')
let count=0
for(const [id,s] of stories.entries()){
 if(s.original){assert(!seasons[id]);continue}
 const arc=seasons[id]
 assert.equal(arc.chapters.length,3)
 assert.equal(arc.chapters[0].starts.length,s.ends.length)
 assert(sceneSheets.objects.labels[arc.tile]&&sceneSheets.places.labels[arc.tile])
 const ends=new Set()
 for(let end=0;end<s.ends.length;end++){
  const log={history:Array(s.steps.length).fill({choice:0}),end,turn:s.steps.length}
  assert.equal(episodeAt(id,log),1)
  log.continued=true
  function walk(){
   if(log.turn===lengthOf(id)){
    ends.add(progressLabel(id,log))
    count++
    return
   }
   const turn=log.turn-s.steps.length
   const {opening,options,secret}=seasonState(id,log)
   assert.equal(episodeAt(id,log),2+Math.floor(turn/4))
   assert(opening)
   assert.equal(options.length,secret?3:2)
   for(const [choice,row] of options.entries()){
    assert.equal(row.length,turn===11?3:2)
    assert(row.every(x=>x.trim().length>1))
    if(s.cast&&turn!==11)assert(/^[012]/.test(row[1]))
    log.history.push({choice})
    log.turn++
    walk()
    log.turn--
    log.history.pop()
   }
  }
  walk()
 }
 assert.equal(ends.size,3)
 console.log(s.title,lengthOf(id),'choices',ends.size,'endings')
}
console.log(count,'continuations')
