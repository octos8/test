const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path')
const assert=require('node:assert/strict')
const code=['stories','summoner','classics','fantasy','season','episodes','dialogues','talk','voices','chat']
 .map(name=>fs.readFileSync(path.join(__dirname,'..',name+'.js'),'utf8')).join('\n')
const {stories,seasons,lengthOf,bookOptions,seasonChoices,answerFor,conversationAt,scriptedMatch,talkOptions,freeMemory}=
 vm.runInNewContext(code+'\n;({stories,seasons,lengthOf,bookOptions,seasonChoices,answerFor,conversationAt,scriptedMatch,talkOptions,freeMemory})')
const fresh=()=>({turn:0,history:[],talks:{}})
const plot=(id,log)=>{
 const s=stories[id]
 if(log.turn===lengthOf(id))return []
 if(log.turn>=s.steps.length)return log.continued?seasonChoices(id,log):[]
 if(s.unlock)return bookOptions(s,log.history)
 if(s.finale&&log.turn===s.steps.length-1)return s.finale
 return s.steps[log.turn].slice(0,2).map(label=>[label])
}
const match=(id,log,user)=>scriptedMatch(id,log,user,conversationAt(id,log),plot(id,log))
function send(id,log,user){
 assert(!match(id,log,user),'incorrect scripted choice for '+id+' '+user)
 const line=answerFor(id,log,user,plot(id,log))
 assert(line.reply&&line.reply.trim().length>1&&!line.reply.includes('undefined'),id+' '+user)
 const past=log.talks[log.turn]??=[]
 past.push(line)
 return line
}
let checks=0
const openings=new Set()
for(const [id,story] of stories.entries()){
 if(!seasons[id])continue
 const intro=fresh()
 const short=['네','아니요','왜요?'].map(t=>send(id,fresh(),t).reply)
 assert.equal(new Set(short).size,3)
 openings.add(send(id,intro,'안녕!').reply)
 assert.notEqual(send(id,intro,'안녕').reply,intro.talks[0][0].reply)
 assert(send(id,intro,'너 누구야?').reply.includes(story.cast?.[0].name||story.actor.split(' ')[0]))
 const markers=['무서워','안 무서워','싸우지 말자','싸우자','도망치자','배고파','고마워','날 안아줘','혼자 있고 싶어','비밀 하나 알려줘','지금 뭐해?','내 이름은 하늘이야','나를 별이라고 불러줘','내 이름이 뭐지?']
 const kinds=['fear','trust','alternative','fight','run','food','thanks','hug','space','secret','now','name','name','recallName']
 for(const [index,text] of markers.entries())assert.equal(send(id,intro,text).kind,kinds[index],text)
 assert.equal(freeMemory(id,intro).name,'별')
 intro.talks[0].splice(-2)
 assert.equal(freeMemory(id,intro).name,'하늘')
 assert.equal(send(id,intro,'나는 치킨을 좋아해').favorite,'치킨')
 assert(send(id,intro,'내가 뭘 좋아해?').reply.includes('치킨'))
 assert(send(id,intro,'내 이름 기억해?').reply.includes('하늘'))
 assert.equal(send(id,intro,'나는 검사야').role,'검사')
 assert.equal(freeMemory(id,intro).name,'하늘')
 assert.equal(send(id,intro,'내 나이는 27살이야').age,'27')
 assert(send(id,intro,'나 몇 살이야?').reply.includes('27'))
 assert.equal(intro.history.length,0)
 assert.equal(conversationAt(id,intro).authored.length,0)
 const log=fresh()
 for(;;){
  const info=conversationAt(id,log)
  const options=plot(id,log)
  for(const [k,[label]] of options.entries()){
   const pick=match(id,log,label)
   assert(!pick.topic&&pick.choice===k,label)
  }
  if(info.active){
   for(const [k,[label]] of talkOptions(info).entries()){
    const pick=match(id,log,label)
    assert(pick.topic&&pick.choice===k,label)
   }
  }
  for(const text of ['지금 무슨 일이야?','안녕하세요','할 수 있어','어떻게 하면 돼?','편의점에 우주고래가 도착했어','나도 좀 도와줄게','내 이름은 푸름이야','난 감자가 좋아','왜?','<img src=x onerror=alert(1)>']){
   const msg=answerFor(id,log,text,options)
   assert(msg.reply&&!msg.reply.includes('undefined'),id+' '+log.turn+' '+text)
   if(story.cast)assert(story.cast[msg.speaker])
   checks++
  }
  if(log.turn===lengthOf(id)){
   if(log.extraOpen)break
   log.extraOpen=true
   continue
  }
  if(info.pause){log.continued=true;continue}
  log.history.push({choice:0,user:options[0][0]})
  log.turn++
  if(log.turn===story.steps.length)log.end=0
 }
}
assert.equal(openings.size,12)
const summoner=fresh()
assert.equal(match(7,summoner,'미안해, 슬라임인 줄 알았어').choice,0)
assert.equal(match(7,summoner,'일당을 반반 나누자!').choice,1)
assert.equal(send(7,summoner,'여왕님 몇 살이야?').kind,'lore4')
const magic=send(7,summoner,'어떤 능력이 있나요?')
assert.equal(send(7,summoner,'왜?').reply,magic.more)
summoner.history.push({choice:0})
summoner.turn++
for(const t of ['연화는 누구야?','연화를 소환하지 마','베라 소환하면 뭐가 달라져?','연화 먼저 부르는 건 어때?','연화랑 베라 중 누구를 먼저 소환할까?','연화 말고 다른 사람이 좋아'])assert(!match(7,summoner,t),t)
assert.equal(match(7,summoner,'검성 연화를 소환해').choice,0)
assert.equal(match(7,summoner,'공간의 마녀를 불러줘').choice,1)
assert.equal(send(7,summoner,'베라, 안녕?').speaker,0)
summoner.turn=3
summoner.history.push({choice:0},{choice:1})
for(const [i,n] of ['세리아','연화','베라'].entries()){
 assert.equal(send(7,summoner,n+', 반가워').speaker,i)
 assert.equal(send(7,summoner,'고마워').speaker,i)
}
console.log(openings.size,'voices across public stories,',checks,'scene and message checks, summoner switching and memory passed')
