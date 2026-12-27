// Free messages are kept in their original order among optional lines.
// A plot choice is committed only on a clear match, never just the actor's name.
function folded(text){
 return text.normalize('NFC').toLowerCase().replace(/[^가-힣ㄱ-ㅎㅏ-ㅣa-z0-9]/g,'').replace(/[ㅋㅎㅠㅜ]+$/,'')
}
// Only explicit navigation requests delegate the next story beat.
// A bare yes or no is always an answer to the person in front of the player.
function continueRequest(raw){
 return /^(다음|다음(장면|이야기|화|회차|편|챕터)(으로|로|가자|보자|보여줘|넘어가|넘겨줘|시작|계속)?|이어서읽기|이야기(를)?(계속|이어줘|계속해|진행해|이어가자)|계속(진행|진행해|진행해줘|읽기)|진행(해|해줘|하자)|네가정해(줘)?|알아서진행(해|해줘)?|스토리(진행|진행해|이어줘)|넘어가자|다음으로|다음으로가자|다음으로넘어가자|계속하자)$/.test(folded(raw))
}
function firstSummonLine(raw,fallback){
 const text=folded(raw)
 if(/죄송|미안|사과/.test(text))return fallback
 if(/슬라임|젤리/.test(text))return '슬라임이요? 어쩐지 옆에서 조그만 게 제 소매를 당기더라니. 잠깐, 저쪽 선로의 먼지가 움직여요.'
 if(/청소|쓸어|빗자루|치워|닦아|먼지|부탁/.test(text))return '그런 거라면 도와드리죠. 빗자루는 당신이 들고, 전 이걸 얼릴게요. …잠깐, 저 먼지에 이빨이 있군요.'
 return fallback
}
function plotIntent(id,turn,text){
 if(id===7){
  if(turn===0){
   if(/^(먼지먹는|청소용|그냥|원래는?)?(슬라임|젤리)(을|이요|요|이야|이었어|이었어요|예요|이에요|이지|이죠|을원했어|을부르려고|을부르려던거야|을소환하려고|을불렀어)?$/.test(text))return 0
   if(/슬라임.{0,5}(부르려|소환하려|불렀|부른거|불러달|부를생각|불러보|원했)|청소.{0,6}(부탁|도와|해줘|하자|하러|하는거|해달|하려고)|빗자루.{0,4}(건네|쥐어|드릴|준다)|먼지.{0,4}(쓸어|치워)|그냥청소|^청소(요|야|죠)?$/.test(text))return 0
   if(/^(여왕님|세리아님?|정말|진짜|너무)?(미안|죄송)|사과할|사과한|슬라임인줄|잘못불|잘못소환|착각했/.test(text))return 0
   if(/(반반|절반|반씩|나누자|나눠요|나눌까|반줄게)/.test(text)&&!/왕관|선물|음식|간식|피자|케이크|슬라임/.test(text))return 1
  }
  if(turn===1&&/^(연화|연화야|검성|검|검문양)(부터|먼저|로|를|으로|나와|부를게|도와줘|부탁해|소환|가자)?$/.test(text))return 0
  if(turn===1&&/^(베라|베라야|마녀|거울|거울문양)(부터|먼저|로|를|으로|나와|부를게|도와줘|부탁해|소환|가자)?$/.test(text))return 1
  if(turn===1&&/소환(해|하|할|시|좀|$)|불러|부르|나와|와줘|먼저$/.test(text)&&!/방법|하는법|가능|할수|해도|정체|알아|부르면|하고싶지|생각해/.test(text)){
   if(/연화|검성|검사/.test(text)&&!/베라|마녀/.test(text))return 0
   if(/베라|마녀/.test(text)&&!/연화|검성/.test(text))return 1
  }
  if(turn===2){
   if(/구조해|구해|청소반부터|사람부터|사람들부터|구하자|구한다|구출|사람.{0,4}살려|청소반.{0,4}살려|거미줄.{0,6}(베어|잘라|끊어|제거)/.test(text))return 0
   if(/(보스|거미).{0,4}(노리|노려|잡|공격|처치|베어)/.test(text))return 1
  }
  if(turn===3){
   if(/얼려|얼리자/.test(text)&&!/얼려먹|아이스|물좀|마실/.test(text))return 0
   if(/발(을|목을?)?묶|연화.{0,4}(해줘|부탁|도와)/.test(text))return 1
  }
  if(turn===4){
   if(/거울.{0,5}(보자|봐|써|비춰|찾|확인)|베라.{0,4}(해줘|부탁|도와|찾아)/.test(text))return 0
   if(/미끼(로|를써|가될)|유인하/.test(text))return 1
  }
  if(turn===5&&/셋다|셋모두|셋이랑|다같이(하자|가자|계약)|같이길드|전부다같이/.test(text))return 3
  if(turn===5&&/계약(한다|해|하자|할게)|길드.{0,3}(만들|세우|차리)/.test(text)){
   if(/다같이|셋|전부|모두|길드/.test(text))return 3
   const names=[/세리아|여왕/,/연화|검성/,/베라|마녀/]
   if(names.filter(re=>re.test(text)).length===1)return names.findIndex(re=>re.test(text))
  }
 }
 if(turn===0){
  const starts={
   0:[/동생.{0,4}(보냈|줬|준거|표야)|동생이(요|에요|야)?$/,/어제.{0,4}(기억|만났|봤)|저를기억/],
   1:[/아직.{0,4}(좋아|마음)|나좋아해/,/사진.{0,5}(언제|누가찍)|언제찍/],
   2:[/글씨.{0,4}(읽|보|봐|확인)|계약서.{0,4}(보자|읽|확인)/,/저주.{0,4}(설명|알려|들려)/],
   3:[/흉터.{0,4}(보여|확인)|왼손.{0,4}(보여|내민)/,/칩.{0,5}(건네|줄게|내민|보여|받아)/],
   4:[/끝까지|다들었|전부들었/,/무슨사연|못들었|안들었/],
   5:[/호수|물가에서/,/나비가|나비였/],
   6:[/정말사형|진짜사형|사형맞/,/검.{0,4}(내려|놔|거둬)/],
   13:[/시계.{0,4}(내거|내꺼|보여|줘)/,/수첩.{0,4}(보여|적|봐)|기록보자/],
  }
  const pair=starts[id]
  if(pair&&pair[0].test(text)!==pair[1].test(text))return pair[0].test(text)?0:1
 }
 if(id===12&&turn===0){
  if(/가방.{0,5}(열|볼|확인|보자|봐|뒤져|꺼내)|음식꺼내/.test(text))return 0
  if(/(무기|검|칼).{0,5}(수거|딱지|붙여)/.test(text))return 1
 }
}
function scriptedMatch(id,log,raw,info,plot){
 const text=folded(raw)
 if(!text)return null
 const groups=[]
 if(info.scene&&info.open)groups.push({topic:true,options:talkOptions(info)})
 if(plot.length)groups.push({topic:false,options:plot})
 if(!info.active)groups.reverse()
 for(const {topic,options} of groups){
  const choice=options.findIndex(([label])=>folded(label)===text)
  if(choice>=0)return {topic,choice}
 }
 if(id===7&&log.turn===0&&/소환.*응한|왜(여기|응|왔|오신|온거|나타)|여기온이유/.test(text)&&!/거절|등급|f급|마력|여자|미녀|슬라임|혼자|안왔|안온|다른/.test(text)){
  const k=info.available.indexOf(2)
  if(k>=0)return {choice:k,topic:true}
 }
 if(id===7&&log.turn===0&&/^(아니요?|아뇨|아니야|아닙니다|아니에요)/.test(text)&&/슬라임|청소/.test(text)&&!/안해|않|싫|말고|아니고/.test(text))return {topic:false,choice:0}
 if(/안할|^안해|안할래|하지마|하지않|지않|싫|말고|안하|안쓸|지말|말자|없을까|안줄|않을|안되|안돼|하지도|안낼|안나누|생각만|만약|취소해|그만|못하|하지말|안불러|안열|안갈|안가|안읽|안꺼|안마|안봐|안싸|안구|아니|거절할|누구|무슨뜻|어떻게|뭐야|뭔데|왜|뭐지|뭐할|어때|할수|할까|부를까|않아|않는|했어|알아|아직|하면|어떤|어디|몇살/.test(text))return null
 const choice=plotIntent(id,log.turn,text)
 if(plot[choice])return {choice,topic:false}
 if(id===7&&log.turn===0){
  const index=/왕관.*(진짜|정말|실제)|진짜왕관/.test(text)?0:/소환.*(응해|응했|온거)|왜(왔|오신|온거|나타)/.test(text)?2:-1
  const k=info.available.indexOf(index)
  if(k>=0)return {choice:k,topic:true}
 }
 // Compare content words rather than broad single-word route regexes.
 const words=s=>s.toLowerCase().match(/[가-힣a-z0-9]+/g)?.map(w=>w.replace(/(한테|부터|으로|에게|에서|이랑|까지|한다|나요|아요|어요|세요|을|를|에|로|과|와|은|는|가|이|다|요)$/,'')).filter(w=>w.length>=2)||[]
 const possible=[]
 for(const {topic,options} of groups){
  options.forEach(([label],index)=>{
   const tokens=words(label)
   const hits=tokens.filter(w=>text.includes(w))
   if(hits.length>=2&&hits.length>=tokens.length*0.66)possible.push({choice:index,topic})
  })
 }
 return possible.length===1?possible[0]:null
}

function freeMemory(id,log){
 const memory={age:'',name:'',favorite:'',role:'',counts:{}}
 const chats=log.talks||{}
 const lines=[]
 for(let i=0;i<=log.turn;i++){
  if(i===stories[id].steps.length)lines.push(...(log.interlude||[]))
  if(i===log.turn)lines.push(...(log.coda||[]))
  if(i!==lengthOf(id)||log.extraOpen)lines.push(...(chats[i]||[]))
 }
 for(const line of lines){
  if(!line.kind)continue
  if(line.name)memory.name=line.name
  if(line.age)memory.age=line.age
  if(line.favorite)memory.favorite=line.favorite
  if(line.role)memory.role=line.role
  const key=line.speaker+'/'+line.kind
  memory.counts[key]=(memory.counts[key]||0)+1
 }
 return memory
}
function speakerFor(id,log,text,past){
 if(id!==7)return {key:id,speaker:0}
 const named=[/세리아|여왕|빙결/,/연화|검성/,/베라|마녀/].findIndex(re=>re.test(text))
 const mostRecent=past.at(-1)
 let active=mostRecent?.speaker
 const story=stories[id]
 if(active==null&&mostRecent?.index!=null)active=Number(conversations[id].scenes[log.turn][mostRecent.index].reply[0])
 if(active==null&&log.turn&&log.turn<story.steps.length)active=story.scene(log.history).speaker
 const offset=log.turn-story.steps.length
 if(active==null&&offset>0&&offset<12){
  const prev=seasonState(id,log,log.turn-1).options[log.history.at(-1).choice]
  active=Number(prev[1][0])
 }
 const available=[0]
 if(log.turn>=2)available.push(log.history[1].choice===0?1:2)
 if(log.turn>=3)available.push(3-available[1])
 const speaker=available.includes(named)?named:active||0
 return {key:[7,'blade','witch'][speaker],speaker,missing:named>=0&&!available.includes(named)?named:0}
}
function playerName(raw){
 const match=raw.trim().match(/(?:내\s*이름(?:은|이|을)?|제\s*이름(?:은|이|을)?|내\s*별명은|(?:^|[ ,!])(?:나는|저는|난|전))\s*([가-힣A-Za-z0-9]{1,12}?)(?:이라고|라고|이야|야|이에요|예요|입니다|이라구|라구|이요|요)(?:[\s.,!~ㅋㅎ]|$)/i)
 const call=raw.match(/(?:날\s*|나를?\s*|저를?\s*|그냥\s+|^)([가-힣A-Za-z0-9]{1,12}?)(?:이?라(?:고)?|으?로)\s*(?:불러|불러줘|불러주|부르)/)
 const simple=raw.trim().match(/^(?:내|제)\s*(?:이름|별명)(?:은|이)?\s+([가-힣A-Za-z0-9]{1,12})[.!~]?$/)
 const corrected=raw.match(/(?:아니고|말고|아니라)\s*([가-힣a-zA-Z0-9]{1,10}?)(?:이야|야|이에요|예요|입니다)[.!]*$/)
 const name=call?.[1]||match?.[1]||simple?.[1]||corrected?.[1]
 if(!name||/뭐|누구|기억|알아|혹시|[0-9]살|싫|잖아|죽을|살거|가겠|할게|가야|해야|진짜|어디|무슨|나중에|내일|지금|이제|먼저|했다|좋아|아니|몰라|먼저|궁금|몇살|말해|사랑|무서|어때|뭔|뭘|꺼|할거|괜찮|했어/.test(name))return ''
 return name
}
function preference(raw,asked){
 if(/싫|별로|않|안\s*좋|뭐|무엇|뭘|기억|너는|너도|네가|니가|당신|널|너를|그대|세리아|연화|베라|\?/.test(raw))return ''
 const direct=raw.trim().match(/^(?:(?:내가|제가)\s*)?(?:제일\s*)?좋아하는\s*(?:건|것은|거는|음식은|간식은|색은)\s*([가-힣A-Za-z0-9 ]{1,12}?)(?:이야|야|이에요|예요|입니다|이요|요)?[.!~]*$/)
 if(direct)return direct[1].trim()
 const match=raw.trim().match(/^(?:(?:나는|난|저는|전|나|내가|저도|나도)\s*)?(?:제일\s*|가장\s*)?([가-힣a-zA-Z0-9 ]{1,18}?)(?:을|를|이|가|은|는)?\s*(?:제일|많이|진짜|정말|너무|가장)?\s*(?:좋아해|좋아하거든|좋아합니다|좋아함|좋아[.!~]*$|좋아$|좋더라|좋아요|먹고\s*싶)/)
 const simple=asked&&!/[?？]|겠|줘|는데|줘요|한다|이름|어때|누구|입니다만|지마|주세요|에서|있어|했어|날씨|아니|진짜|지금|선택|가능|다시|별로|나이|먹|하고|먼저|싫|하고싶|할까|저기|무서|무섭|안녕|이름|도와|힘들|괜찮|어떻|누구|어디|사랑|싫어|배고|싸우|고마|뭐|소환|살이/.test(raw)&&raw.trim().match(/^([가-힣a-zA-Z0-9 ]{1,14}?)(?:이요|요|이야|야|입니다)?[.!~]*$/)
 const value=(match?.[1]||simple?.[1]||'').trim()
 return /^(응|네|좋아|아니|그래|왜|싫어|글쎄|없어|나도|너|당신|나|저|너무|정말|진짜|고마워|알겠어|모르겠어|반가워|그냥|몰라|안녕|아무거나)$/.test(value)?'':value
}
function sceneContext(id,log){
 const story=stories[id]
 const turn=log.turn
 const first=story.steps.length
 let line=story.first
 if(turn===lengthOf(id)){
  if(log.extraOpen)return conversations[id].memory
  line=seasons[id]?seasons[id].chapters.at(-1).endings[log.history.at(-1).choice][2]:bookOptions(story,log.history.slice(0,-1))[log.end][2]
 }else if(turn>=first&&log.continued){
  const n=turn-first
  if(n%4===0)line=seasonState(id,log).opening
  else{
   line=seasonState(id,log,turn-1).options[log.history.at(-1).choice][1]
   if(story.cast)line=line.slice(1)
  }
 }else if(turn){
  const index=turn-1,k=log.history.at(-1).choice
  if(story.unlock)line=bookOptions(story,log.history.slice(0,-1))[k][2]
  else if(turn===first)line=story.outcomes?.[log.end]||story.steps[index][4+k]
  else if(story.cast)line=story.scene(log.history).event.split('\n')[0]
  else line=story.steps[index][4+k]
 }
 return line.replace(/\s+/g,' ').trim()
}
function answerFor(id,log,raw,plot=[]){
 const info=conversationAt(id,log)
 const text=folded(raw)
 const {key,speaker,missing}=speakerFor(id,log,text,info.past)
 const story=stories[id],v=voices[key]||voices[4]
 const memory=freeMemory(id,log),name=memory.name
 const last=info.past.at(-1)
 const prev=last?.kind&&last.speaker===speaker?last:null
 const informal=v.style==='반말'||v.style==='무협'
 const royal=v.style==='궁정'
 const tone=(polite,casual,court=polite)=>royal?court:informal?casual:polite
 const nick=name?name+(informal||royal?'':' 님'):''
 const address=nick?nick+', ':''
 const actor=story.cast?.[speaker]?.name||story.actor
 const count=kind=>memory.counts[speaker+'/'+kind]||0
 const send=(kind,answer,props={})=>{
  const choices=Array.isArray(answer)?answer:[answer]
  let reply=choices[count(kind)%choices.length]
  if(reply===prev?.reply&&choices.length===1)reply=v.again
  return {user:raw,kind,speaker,reply,...props}
 }
 const follow=/^(진짜|정말)?(왜(요|지|그래|그런데|그랬어|그랬어요|그러는데|인데|야|그런거야|그렇죠|죠|그렇게생각해)?|이유(가뭐야|는요|는|가뭔데)?|그래서(요|어떻게됐어)?|그다음(은|은요)?|그리고(요)?|더(자세히)?(말해|알려|얘기해|이야기해)(줘|주세요|봐)?|계속(해|말해|얘기해)?|어떻게(요)?|진짜(요|야)?|정말(요|이야)?|무슨뜻(이야|이에요)?|뭔데|자세히|어째서|그게무슨말이야)$/.test(text)
 const yes=/^(ㅇ+|네+|넵+|넹+|응+|웅+|엉|어|좋아(요|그래)?|그래(요)?|맞아(요)?|당연(하지|하죠)?|물론(이지|이죠)?|알았어(요)?|그러자|오케이|ok|yes|콜|동의해|그래줘|부탁해|괜찮아(요)?|가자|해줘|해봐|해요)$/.test(text)
 const no=/^(ㄴ+|아니(요|여|야|오|에요|예요|죠|거든|그게아니라|그런거아니에요|그런게아니에요)?|아닙니다|그런뜻이아니야|아녀|아닐걸|아니라니까|아뇨|싫(어|어요|다|은데)|별로(야|요)?|거절(할게|해)?|그건싫어|안돼(요)?|안해(요)?|아직|no|됐어(요)?|그만(해|요)?|하지마(세요)?)$/.test(text)
 const askFavorite=tone('그쪽은 뭘 제일 좋아해요?','넌 뭘 제일 좋아해?','그대의 취향은 어떻소?')
 const why=v.why
 const storyLine=()=>sceneContext(id,log)
 const hero=story.cast?.[missing]
 if(missing)return send('absent'+missing,[hero.name+'는 아직 소환진 너머에 있어요. '+(missing===1?'검을 든 문양이 그 사람의 표식이죠.':'보랏빛 거울이 그 사람의 표식이에요.'),hero.name+'에게 할 말이 있나요? '+(log.turn===0?'먼저 우리 사이의 오해부터 풀까요?':'소환진이 켜지면 이름을 불러 봐요.')])
 const given=playerName(raw)
 const role=text.match(/(?:난|나는|전|저는|내직업은|내역할은)((?:[sa-f]급)?(?:대?마법사|마왕|소환사|검사|기사|학생|가수|헌터|의사|직장인|백수|배달원|남자|여자|용사|모험가|대학생|선생님|탐정|경찰|군인|개발자|신|인간|요정|치유사|성녀|공주|왕자))(?:인데|이다|이야|야|입니다|예요|이에요|$)/)?.[1]
 if(role){
  const label=role.replace(/^([a-fs])급/,(_,grade)=>grade.toUpperCase()+'급')
  return send('role',address+label+tone('… 그렇게 소개하니 더 궁금해졌어요. 그다음엔 어떤 얘기를 들려줄 거예요?','! 새로 알았네. 어떤 얘기부터 들려줄래?','이라니, 그대의 이야기가 궁금하군.'),{role:label})
 }
 if(/내(직업|역할)|제(직업|역할)|나는무슨일/.test(text))return send('recallRole',(memory.role||story.role)+tone('이라고 기억해요.','이라고 기억해.','인 것으로 알고 있소.'))
 const years=text.match(/(?:^|난|나는|전|나는지금|내나이는|저는|제나이는)([1-9]\d?)살(?:이야|입니다|이에요|이요|야|$)/)?.[1]
 if(years)return send('age',address+years+tone('살이군요. 올해 꼭 해 보고 싶은 일도 있어요?','살이구나. 올해는 뭘 해 보고 싶어?','살이군. 올해의 소망은 무엇이오?'),{age:years})
 if(/내나이|제나이|나몇살|내가몇살|저몇살/.test(text))return send('myAge',memory.age?memory.age+tone('살이라고 했어요.','살이라고 했잖아.','살이라 했소.') :tone('아직 나이는 얘기해 준 적이 없어요.','아직 나이는 못 들었어.','아직 듣지 못했소.'))
 if(given){
  const greeting=tone('앞으로 그렇게 부를게요. 제 이름은 '+actor+'예요.','난 '+actor+'. 다음번엔 내가 먼저 불러 줄게.','그 이름으로 기억하겠소. 나는 카시안이오.')
  const base=given+(informal||royal?'':' 님')+', '
  const tail=/무섭|무서|두려/.test(text)?v.fear:/힘들|슬퍼|지쳤/.test(text)?v.care:greeting
  return send('name',base+tail,{name:given})
 }
 if(/(내|제)(이름|별명|이름이|이름은|이름좀)|나(를)?뭐라(고)?부|나(를)?기억|나누구|난누구|내가누구/.test(text)){
  if(!name)return send('askName',tone('아직 어떻게 불러야 할지 몰라요. 이름이나 별명 하나 알려 줄래요?','아직 네 이름을 못 들었어. 뭐라고 부르면 돼?','그대의 이름을 직접 들려주겠소?'),{ask:'name'})
  return send('recallName',[nick+tone(', 제가 제대로 기억하고 있죠?',', 내가 잊을 리 없잖아.',', 잊지 않고 있소.'),tone('처음 들었을 때부터 기억했어요. ','내가 먼저 불러 볼게. ','내가 기억하는 이름은 하나요. ')+nick+'.'])
 }
 if(prev?.ask==='name'&&!yes&&!no&&!follow&&/^[가-힣a-zA-Z0-9]{1,10}[.!]?$/.test(raw)&&!/뭐|누구|어떻게|싫어|비밀|무서|모르|안녕|좋아|고마|됐어/.test(text)){
  const n=raw.replace(/[.!]$/,'').replace(/(이야|예요|이에요|입니다|이요|야|요)$/,'')
  if(n)return send('name',n+tone(' 님, 이제 기억할게요.','! 잘 기억해 둘게.','… 좋은 이름이군.'),{name:n})
 }
 if(/(내가|제가|나는|난|내|제)(제일|가장)?(좋아하|좋아했|뭐좋아|뭘좋아|취향|최애)|뭘좋아했|좋아하는거기억/.test(text)&&(!/좋아하는(건|것은|거는|음식은|간식은|색은)/.test(text)||/뭐|기억|뭔|뭘/.test(text))){
  return memory.favorite?send('recallLike',address+memory.favorite+tone(' 좋아한다고 했잖아요. 제대로 기억하고 있어요.',' 좋아한다고 했잖아. 맞지?',' 좋아한다고 하지 않았소?')):send('askLike',askFavorite,{ask:'favorite'})
 }
 if(yes&&prev?.kind==='now'&&key===7)return send('crown','눈 감아 봐요. …됐어요. 이번에는 당신이 여왕이네요. 첫 명령은 뭔가요?')
 if(yes&&prev?.kind==='food')return send('meal',(memory.favorite||v.food)+tone('부터 같이 먹어요. 제 옆자리는 비워 놨어요.','부터 같이 먹자. 내 옆자리는 비워 놨어.','부터 함께 먹읍시다.'))
 if(yes&&prev?.kind==='heart')return send('close',v.hand)
 if((follow||yes)&&prev?.more)return send('more:'+prev.kind,prev.more)
 if(follow&&last?.index!=null&&last.index%2===0&&info.available.includes(last.index+1)&&/왜|어떻게|이유|언제|어떤|뭔|어디|그럼|정말|누구|뭐|그래서|어째서|얼마|혹시/.test(info.scene[last.index+1].label)){
  return {index:last.index+1,user:raw}
 }
 if((follow||yes||no||/무슨소리|무슨말|뭔소리|무슨뜻|뭔말/.test(text))&&log.turn===0&&firstReplies[id]&&!info.past.length){
  const start=firstReplies[id]
  return send('opening',start[yes?0:no?1:2],{more:v.want})
 }
 if(/(지금|너는|넌|세리아|여왕님|그쪽은|너|당신)?(뭐하(고있|는중|니|냐|시|세요)|뭐해|뭐하는거|뭐하는데|뭘하고)/.test(text)&&!/뭐해야|뭐해도|뭐하는사람|뭐하는분|뭐해줄|뭐해볼/.test(text))return send('now',[activities[key]||storyLine(),v.secret],{more:v.want})
 if(/나랑결혼|결혼해|나랑사귀|남친있|여친있|여자친구있|남자친구있|애인있|사귀는사람|관심있|좋아하는사람|연애해/.test(text)){
  const proposal=/결혼|나랑사귀/.test(text)
  return send('date',proposal?tone('벌써 그렇게 멀리 생각했어요? 저는 일단 둘이 저녁부터 먹고 싶어요.','벌써? 그 전에 나랑 단둘이 밥부터 먹자.','그대의 뜻은 알겠소. 첫 춤부터 함께하겠소?'):tone('지금 마음이 쓰이는 사람이라면 바로 앞에 있네요. 그쪽은요?','계속 신경 쓰이는 사람은 하나 있어. 네 얘기야.','마음에 둔 이라면 그대 앞에 고백하는 중이오.'),{more:v.love})
 }
 if(/궁금한(게|거|것)|질문(이|해)|물어봐도|묻고싶/.test(text))return send('question',tone('물어봐요. 이번엔 제가 대답할 차례네요.','응, 궁금한 게 뭔데?','원하는 것을 물으시오.'))
 if(/날씨|비가와|눈이와|추워|더워/.test(text))return openReply(raw,prev,send,tone,v,storyLine,address)
 const either=raw.match(/([가-힣A-Za-z0-9]+?)(?:이|가)?\s*(?:좋아|아니면|랑|하고|이랑|vs)\s*[,?]?\s*([가-힣A-Za-z0-9]+?)(?:이|가)?\s*(?:좋아|중에?|어때|어느|뭐|골라|택해)/i)
 if(either&&either[1]!==either[2])return send('either',tone('저라면 ','난 ','나라면 ')+either[1]+'! '+either[2]+tone(' 쪽은 어때요?',' 쪽은 어때?',' 쪽은 어떻소?'))
 if(/지켜줘|지켜줄래|지켜주세요|보호해/.test(text))return send('protect',tone('제가 앞에 설게요. 여기서부터 제 손을 꼭 잡고 따라와요.','내가 지킬게. 내 손 절대 놓지 마.','그대는 내가 지키겠소. 내 뒤에 서시오.'),{more:v.fight})
 if(/내가도와|도와줄게|걱정하지마|걱정마/.test(text))return send('offer',v.thanks,{more:v.want})
 if(!/소환/.test(text)&&/(뭐|뭘|무엇)(을|부터|를|하면|해야|해|할|하)(좋|될|야|까|지|면|돼|되|할|하|해|달|도|래)|어떡|어쩌|어떻게(하면|해야|할|하지|진행|하는)|도와(줘|주|줄)|힌트|추천|방법|선택지|다음(행동|목표)/.test(text)&&!/좋아|먹|취미|소원/.test(text)){
  if(!plot.length)return send('guide',tone('이제 잠깐 숨을 돌려요. 못다 한 이야기부터 들어 볼까요?','이제 쉬어도 돼. 아까 못 한 얘기 있어?'))
  return send('guide',address+tone('우선 ','일단 ','먼저 ')+'“'+plot[0][0]+'”'+tone(' 쪽은 어때요? 결정은 맡길게요.',' 쪽은 어때? 네가 정하면 맞춰 줄게.',' 쪽을 권하겠소.'),{more:'“'+plot[1][0]+'”'+tone('도 가능해요. 조금 더 생각해 봐요.','도 가능해. 서두르지 마.','도 고려해 보시오.')})
 }
 if(/여긴어디|여긴어딘|여기(가|는)?(어디|어딘)|지금(어디|어떤상황|무슨일)|어디에있|상황(이|설명|정리|요약)|무슨일|어디까지|줄거리|방금뭐|다시말해/.test(text)){
  const opening=story.opening.split(/[.?!\n]/)[0]+'.'
  return send('scene',log.turn?storyLine():opening+' '+story.first,{more:storyLine()})
 }
 if(/너(는|가|넌)?누구|누구(야|니|세요|시죠|신|냐|지|임|예요|에요)|누구신가|자기소개|이름(이|은|좀|알려|뭐)|^이름$|성함|직업|정체|뭐하는(사람|분|애)|네소개|너소개/.test(text)&&!/동생|좋아|사랑|누구편|누구거/.test(text)){
  const who=voices[key]?v.who:story.actor+', '+story.job+'입니다.'
  return send('who',[who,actor+tone('라고 불러 주세요. ','라고 불러. ','이라 부르시오. ')+v.want],{more:v.want})
 }
 if(/왜살|꿈이|꿈은|소원|뭐하고싶|뭘하고싶|뭐할거|오늘어땠|목표|원하는|뭘원해|바라는|바람이/.test(text))return send('want',[v.want,v.why],{more:why})
 if(/비밀|숨기(고|는)|숨긴|몰래|재밌는(얘기|이야기)|웃긴(얘기|이야기)|농담해|심심/.test(text))return send('secret',[v.secret,v.joke,v.why],{more:v.want})
 const negative=/(안좋|안잡|않|말아|싫|하지마|못해|아니|그만|거절|놓아|놔|떼|멀어)/.test(text)
 if(/손잡고싶지|손(을)?잡지마|안아주지마|다가오지마|혼자있|건드리지|오지마|다가오지|손(을)?(놔|놓|떼)|내버려|저리가|말걸지|그만해|조용히해|만지지|꺼져|하지마|싫어해|좋아하지않|안좋아해|싫다니까|맘에안들|기다려|잠깐만|멈춰|잠시만/.test(text)){
  return send('space',[tone('알겠어요. 여기서 멈출게요. 다시 얘기하고 싶을 때 불러 줘요.','알았어. 더 다가가지 않을게. 필요하면 불러.','그대의 뜻대로 물러나겠소.'),tone('네. 기다릴게요.','응. 기다릴게.','기다리겠소.')])
 }
 if(/죽기싫|무섭|무서|무셥|두렵|두려|겁(이|나|났)|겁먹|겁쟁|불안|떨려|떨리|긴장|공포|살려|걱정/.test(text)&&!/도망|달아나|후퇴|안무|안두려|무섭지않|걱정마|겁안|무섭지도않|걱정하지마/.test(text)){
  if(/너(도|는)|너무섭|넌|당신(도|은)/.test(text))return send('theirFear',tone('저도 떨려요. 그래도 혼자일 때보다 훨씬 나아요.','나도 무서워. 그래도 네가 있어서 조금은 나아.','나도 그대만큼 두렵소.'),{more:why})
  return send('fear',[address+v.fear,v.care,tone('천천히 숨 쉬어요. 조금 괜찮아졌어요?','내 목소리 들려? 호흡을 맞춰 보자.','내 목소리에 맞추어 숨을 쉬시오.')],{more:v.care})
 }
 if(/우울|힘들|울고|울음|눈물|슬프|슬퍼|슬픔|외로|외롭|기운없|지쳤|지친|지쳐|걱정돼|속상|위로|고민|피곤|졸려|죽고싶|포기|망했|공허|ㅠ|ㅜㅜ/.test(text)||/[ㅠㅜ]{2,}/.test(raw)){
  return send('care',[address+v.care,tone('지금 제일 마음에 걸리는 일이 뭐예요? 하나만 얘기해도 돼요.','뭐가 제일 힘들었어? 하나만 얘기해도 돼.','그대의 마음을 무겁게 한 일을 한 가지 들려주겠소?'),v.hand],{more:tone('지금은 옆에 있어 줄까요? 아니면 조용히 들어 줄까요?','옆에 있어 줄까? 아니면 가만히 들어 줄까?','곁에서 조용히 듣겠소.')})
 }
 if(/아프|아파|부상|피가|다쳤|다친|치료|붕대|약줘|상처/.test(text)){
  if(/너|어디|괜찮|당신/.test(text))return send('wound',tone('조금 긁혔어요. 걱정해 줘서 고마워요. 이쪽은 괜찮아요?','살짝 긁힌 거야. 넌 괜찮아?','작은 생채기요. 그대는 무사하오?'))
  return send('hurt',address+tone('잠깐 멈춰요. 어디가 아픈지 말해 줄래요? 제가 곁에 있을게요.','잠깐 멈추자. 어디 다쳤어? 내가 옆에 있을게.','멈추시오. 어디를 다쳤는지 내게 알려 주겠소?'))
 }
 if(/화나|화났|짜증|열받|빡쳐|미워|실망|서운|화가나|바보|거짓말|못믿|안믿|의심|수상/.test(text)){
  if(/못믿|안믿|의심|수상|거짓말/.test(text))return send('doubt',tone('제 말만 믿기 어렵겠죠. 어디부터 같이 확인해 볼까요?','내가 틀릴 수도 있어. 어디가 제일 수상해?','내 말을 의심하는 건 그대의 권리요. 무엇을 먼저 확인하겠소?'),{more:storyLine()})
  return send('angry',tone('제가 뭘 놓쳤나요? 어느 말이 마음에 걸렸는지 듣고 싶어요.','내가 무슨 말을 잘못했어? 이번엔 끼어들지 않고 들을게.','어디서 마음이 상했는지 들려주시오.'),{more:v.care})
 }
 if(/싸움은하고싶지|하고싶지않|하기싫|^안해|^안할거|(싸우|공격|죽이|죽여|때리|베어|싸움|싸울|때려|도망|도망가|검을뽑|소환|계약|열|읽|꺼내|잡|들어가|선택|그렇게하|하)(고싶지|기싫|기전에|지말|지않|지마|면안|는건싫|는건아니)|안(싸|때|소환|도망|열|할래|가|잡|불러|꺼내)|말고|못하겠|그건아니|안할래|다른방법|다른선택/.test(text)){
  return send('alternative',tone('그 방법은 미뤄 둘게요. 다른 방법을 같이 찾아볼까요?','그렇게는 안 할게. 네가 생각해 둔 다른 방법이 있어?','좋소. 다른 길을 찾아보지.'),{more:plot[1]?tone('그럼 이건 어때요? ','그럼 이건 어때? ','이쪽은 어떻소? ')+'“'+plot[1][0]+'”':v.want})
 }
 if(/안무|안두려|무섭지않|걱정마|걱정하지마|안심해|겁안|할수있|힘내|파이팅|화이팅|응원|믿(을게|어|고|는다|자|을래|습니다)|내가지켜|지켜줄|맡겨|내가도와|내가할|괜찮을거/.test(text)){
  return send('trust',[address+tone('그 말에 힘이 나네요. 그럼 저도 당신 옆에 설게요.','그 말 믿을게. 이번엔 내가 네 뒤를 봐 줄 차례다.','그대가 곁에 있다니 나도 마음이 놓이는군.'),v.thanks,v.want],{more:why})
 }
 if(/미안|죄송|사과할|잘못했|용서/.test(text))return send('sorry',[tone('사과해 줘서 고마워요. 이제 제 쪽 얘기도 들어 줄래요?','응, 괜찮아. 나도 내 얘기를 좀 해도 될까?','사과는 받았소. 내 이야기도 잠시 들려주고 싶군.'),v.care],{more:v.want})
 if(/고마|감사|고맙|땡큐|ㄱㅅ|덕분|최고|수고|잘했어|든든/.test(text))return send('thanks',[v.thanks,tone('이번엔 제가 고맙다고 말할 차례네요.','나도 고마워. 네가 먼저 말해 줘서 다행이다.','그대의 마음은 잘 받았소.'),v.hello])
 if(/안녕히|잘가|잘자|굿밤|굿나잇|나중에봐|또봐|내일봐|잘있어|바이바이|다음에봐|자러갈/.test(text))return send('bye',address+tone('다음에 만날 때까지 이 이야기는 제가 기억해 둘게요. 편히 쉬어요.','잘 쉬어. 다음에 오면 여기서 이어서 얘기하자.','부디 편히 쉬시오. 다음을 기다리겠소.'))
 if(/(손(을)?(잡|내밀|뻗|건넨)|손잡|악수|손줘|손좀|잡아줘|손을포개|쓰다듬|토닥|안아|포옹|껴안|기댄다|기대도|허그|꼭안)/.test(text)&&!negative){
  if(/안아|포옹|껴안|허그|꼭안/.test(text))return send('hug',[address+tone('이리 와요. 팔을 살짝 둘렀어요. 이 정도면 편해요?','이리 와. 이렇게 안아 주면 돼? 불편하면 언제든 말해.','가까이 오시오. 어깨를 감싸도 괜찮겠소?'),v.care],{more:v.hand})
  return send('hand',[v.hand,v.thanks,tone('조금 더 이대로 있어도 괜찮아요?','조금만 더 이러고 있을까?','조금만 더 이래도 좋겠소?')],{more:v.care})
 }
 if(/(?:너가|네가|니가|세리아가|연화가|베라가|당신이|해리가|이준이가|무영이가|카일이)좋아|(?:너|날|나를|저를|저|당신|나|내가|저를|니가|네가|제가|나랑|우리가|나한테|제게|세리아|연화|베라|이준|무영|카일|해리)(?:도|가|는|를|을)?(?:정말|혹시|얼마나|많이|너무|진짜)?좋아(하|해|한|요|해요|하는|해줘)|사랑(해|하|한|스러)|고백|사귀|키스|뽀뽀|데이트|두근|반했|설레|보고싶|결혼하|우리사이|호감|이상형|내가어때|나어때|날어떻게생각|나를어떻게생각|내첫인상|내가좋아|널좋아|^좋아해(요)?$/.test(text)&&!negative&&!/뭐|뭘|좋아하는(음식|노래|색|거|게|것|건|걸)|뭘좋아/.test(text)){
  return send('heart',[address+v.love,v.hand,v.want,v.secret],{more:why})
 }
 if(/예쁘|이쁘|이뻐|예뻐|귀여|귀엽|귀욤|멋있|멋져|잘생|아름다|아름답|매력|눈부셔/.test(text))return send('praise',[tone('방금 말 듣고 제가 웃는 거 보였어요? 숨기려고 했는데.','그런 말 갑자기 하면… 나 지금 얼굴 빨개졌지?','그대가 그렇게 말하니 거울이 궁금해지는군.'),v.thanks,v.love],{more:v.love})
 const meal=text.match(/(라면|떡볶이|치킨|김밥|삼겹살|피자|아이스크림|초밥|국수|만두|짜장면|고기|마카롱|케이크|초콜릿|탕후루|빵|커피|유자차|맥주|햄버거|마라탕|파스타|김치찌개|볶음밥|냉면)/)?.[1]
 if(meal&&/먹자|먹을래|먹으러|먹고갈|먹어|먹을까|마시자|마실래|사줄게|드실래|줄까/.test(text))return send('share',meal+tone(' 좋아요! 제 몫까지 챙겨 주는 거예요?',' 좋지! 나 벌써 배고파. 같이 먹자.',' 좋소. 한 자리 내어 주겠소?'),{more:v.thanks})
 const liking=raw.trim().match(/(?:^|\s)([가-힣A-Za-z0-9]{2,12}?)(?:을|를)?\s*좋아(?:해|하세요|하니|하냐|하나요|해요|함)[?？]+$/)
 if(liking&&!/내가|나를|저를|네가|니가|뭐|그렇게|너도|어떤|누구|얼마나|많이|제일/.test(liking[1]))return send('interest',liking[1]+tone(' 얘기라면 좋아요. 그쪽은 언제부터 관심이 있었어요?',' 좋아하지! 넌 언제부터 좋아했어?',' 이야기는 좋아하오. 그대는 어떻소?'),{more:v.secret})
 const favorite=preference(raw,prev?.ask==='favorite')
 if(favorite){
  return send('like',address+'“'+favorite+'”'+tone(' 기억해 둘게요. 어떤 점이 제일 좋아요?',' 기억해 둘게. 어떤 게 제일 좋아?',' 기억해 두지. 어떤 점이 마음에 들었소?'),{favorite,ask:'reason'})
 }
 if(/(?:뭐|뭘|무엇|어떤|어느).*(?:먹지|좋아|선호|먹을|먹고|먹어)|좋아하는(거|게|음식|것|메뉴|간식|건|걸)|최애|취향|배고|배가고|먹자|같이밥|밥먹|한잔할|식사|간식|먹으러/.test(text)){
  const a=tone('제가 제일 좋아하는 건 ','내가 제일 좋아하는 건 ','내가 좋아하는 건 ')+v.food+'! '
  const b=memory.favorite?tone('다음엔 ','다음엔 ','다음은 ')+memory.favorite+tone('도 같이 준비해 볼까요?','도 같이 준비해 볼까?','도 준비할까 하오.'):askFavorite
  return send('food',[a+b,v.food+tone(' 생각하니까 벌써 배고파졌어요. 같이 먹을래요?',' 얘기하니까 배고프다. 같이 먹자.',' 생각이 나는군. 함께 들겠소?')],{ask:memory.favorite?'':'favorite',more:memory.favorite?b:undefined})
 }
 if(/(?:카페|영화|놀이공원|공원|산책|바다|노래방|여행|데이트|동물원|맛집|식당|쇼핑|소풍|피크닉).{0,6}(갈래|갈까|가자|같이|하자|보자|볼래|먹자|가요|볼까|해요)/.test(text)){
  const place=text.match(/카페|영화|놀이공원|공원|산책|바다|노래방|여행|데이트|동물원|맛집|식당|쇼핑|소풍|피크닉/)[0]
  return send('outing',address+place+tone(' 좋죠. 오늘 다 끝나고 같이 갈까요?',' 좋아! 언제 갈까?',' 좋군. 둘만의 시간을 비워 두겠소.'),{more:v.hand})
 }
 if(/같이(가|하|가자|있|갈|해|도망)|함께(할|가|해|하|있)|곁에있|친구(할|하|해|가되|가돼)|동료가|같이다니|우리편|같은편|팀이|옆에있|같이있|혼자가아니/.test(text))return send('team',[tone('좋아요. 걸음이 빨라지면 소매를 당겨 줘요. 나란히 가요.','좋아. 내 옆자리는 처음부터 비워 뒀어.','좋소. 그대의 곁을 지키겠소.'),v.hand,v.thanks],{more:v.want})
 if(/도망|떠나자|피하자|후퇴|숨자|탈출|튀자|달아나|여기서나가|집에가|물러나|숨는다/.test(text))return send('run',[v.run,v.hand],{more:v.care})
 if(/싸우|싸울|싸워|때리|때린|때려|공격|전투|죽이|죽여|검을(뽑|든|휘)|찔러|찌른|베어|발차기|주먹|덤벼|쓰러뜨|해치우|맞서|물리치|한판|처치/.test(text)){
  if(/(너|널|당신|세리아|연화|베라)(를|을|랑)?(죽|때|공격|베|싸|찔)/.test(text))return send('stop',tone('잠깐, 한 발 물러설게요. 저한테 왜 화가 났는지부터 들을 수 있을까요?','잠깐, 물러날게. 나한테 왜 화났는지부터 말해 줄래?','그대와는 싸우고 싶지 않소. 이유를 말해 주시오.'))
  return send('fight',[v.fight,tone('지금 바로 움직이면 서로 놓칠 수 있어요. 신호부터 정하죠.','우리 먼저 신호를 정하자. 서로 놓치면 곤란하잖아.','우선 신호부터 정합시다.')],{more:v.run})
 }
 if(/취미|쉬는날|평소에|평소엔|주말|여가/.test(text))return send('hobby',[v.secret,v.want],{more:v.why})
 if(/시전|마법(을)?(보여|써|쓴다|사용|쓰자)|결계(를)?(친다|만들)|주문(을)?외|마법배|마법(을)?가르|스킬(을)?(써|시전|발동)/.test(text)){
  const power=key===7?'손끝에 아주 작은 눈송이부터 만들어 봐요. 제가 그 옆에 얼음 꽃잎을 붙일게요.':key==='witch'?'손가락으로 동그라미 하나만 그려 봐. 반대편 출구는 내가 열게.':key==='blade'?'난 칼로 할게! 마법이 닿을 곳에 표시 하나만 해 줘.':v.fight
  return send('magic',power,{more:v.secret})
 }
 if(id===7&&/소환(하는|하는법|해도|할수|방법|진)|어떻게(불러|소환)/.test(text))return send('howSummon',tone('소환진에 마력 1을 흘리고 원하는 이름을 불러요. 응답이 오면 마력이 돌아와요.','소환진에 마력 1을 흘리고 원하는 이름을 불러. 응답이 오면 마력이 돌아와.'),{more:v.want})
 if(key===7&&/왕관|여왕인|왕궁/.test(text))return send('royal','제 대관식 때 북쪽 호수의 첫 얼음으로 만든 왕관이에요. 햇볕에 녹을까 봐 늘 신경 쓰이죠.',{more:v.secret})
 if(key===7&&/소환.*응한|왜(여기|응|왔|오신|온거|나타)|여기온이유/.test(text))return send('call','왕실 회의가 여덟 시간째였어요. 그런데 마침 소환진 너머에서 당신 목소리가 들렸죠.',{more:v.want})
 if(/내가먼저|앞장(선다|설게)|먼저갈게/.test(text))return send('lead',tone('그럼 제가 뒤를 살필게요. 멀어지면 이름을 불러 줘요.','그럼 난 네 뒤를 지킬게. 너무 앞서가진 마.','그대의 뒤는 내게 맡기시오.'),{more:v.hand})
 const entry=lore[key]?.find(([test])=>test.test(text))
 if(entry){
  const n=lore[key].indexOf(entry)
  return send('lore'+n,[entry[1],entry[2]],{more:entry[2]})
 }
 if(/^(?:안녕|안뇽|안뇨|안냐|하이|ㅎㅇ|반가|반갑|방가|여보세|좋은아침|hello|hi$|왔어|나왔어|나야|오랜만|반갑|잘지내|오하요|저기$|야$)|반가워|안녕하세요|처음뵙|반갑습니다/.test(text)||/👋/.test(raw)){
  return send('greet',[address+v.hello,tone('다시 만나서 반가워요. ','또 왔네! ','또 만났군. ')+(name?nick+'.':v.who),address+v.joke],{more:v.who})
 }
 if(yes||no){
  const variants=yes?[tone('좋아요. 함께 있다는 것만으로도 한결 마음이 놓여요.','좋아. 그럼 나랑 보폭부터 맞추자.','좋소. 그대가 함께한다니 든든하군.'),v.thanks,v.hand]:[tone('알겠어요. 서두르지 않을게요. 마음에 걸리는 점이 있어요?','알았어. 마음에 걸리는 게 있으면 말해 줘.','그대의 뜻을 존중하겠소.'),v.care,tone('다른 얘기를 꺼내 볼까요?','그럼 다른 얘기 해 볼까?','화제를 바꿔 보겠소?')]
  return send(yes?'yes':'no',variants,{more:yes?v.want:v.secret})
 }
 if(follow)return send('why',[prev?.kind==='more:want'?v.secret:v.why,v.want,v.secret],{more:v.again})
 if(/^[ㅋㅋㅎ]+|하하|웃는다|웃었|미소|웃기|재밌|웃겨|웃는|킥킥|웃음/.test(text)||/[ㅋㅎ]{2,}|[😂🤣😆]/.test(raw))return send('laugh',[v.joke,v.secret,v.thanks],{more:v.secret})
 if(/행복|기뻐|성공|신난|기분좋|신나|축하|좋은일|해냈|해냈다/.test(text))return send('joy',address+tone('좋은 소식인가 봐요. 제일 먼저 누구한테 알려 주고 싶었어요?','좋은 일 있었구나! 내가 먼저 축하해도 돼?','경사로군. 나도 그 기쁨을 나누고 싶소.'),{more:v.joke})
 if(/모르겠|몰라|글쎄|침묵|가만히|말없이|바라본다|쳐다본다|아무말|고개를숙|생각한다/.test(text)||!text)return send('pause',[address+tone('말이 떠오를 때까지 옆에 있을게요. 고개만 끄덕여도 돼요.','말 안 해도 돼. 나 잠깐 여기 같이 있어도 돼?','천천히 생각하시오. 기다리겠소.'),v.care,v.hand],{more:v.secret})
 if(/너는|너도|넌|그쪽은|당신은|그대는|넌어때|어때|기분|뭐해|뭐하고|뭐하니|괜찮|잘지냈|뭐하냐/.test(text)){
  const reply=prev?.kind==='like'?v.food+tone(' 좋아해요.',' 좋아해.',' 쪽이오.'):v.want
  return send('self',[reply,v.secret,v.why],{more:why})
 }
 if(prev?.ask==='reason'&&memory.favorite&&/때문|맛있|좋아서|잖아|재밌|달콤|거든|편해|이뻐|예뻐|이니까|라서|서야|매콤|매워|해서|귀엽/.test(text))return send('reason',memory.favorite+tone(' 얘기를 할 때 목소리가 달라져요. 다음에도 그 얘기를 꺼내 줘요.',' 얘기할 때 눈이 반짝이는구나. 다음에 또 들려줘.',' 이야기를 할 때 그대의 표정이 좋군.'),{more:v.secret})
 return openReply(raw,prev,send,tone,v,storyLine,address)
}

// Keep an unrecognised idea in the conversation. It is never a plot vote.
function openReply(raw,prev,send,tone,voice,scene,address){
 const words=raw.normalize('NFC').match(/[가-힣a-zA-Z0-9]{2,}/g)||[]
 const tokens=words.map(w=>w.replace(/(한테|에서|에게|으로|이랑|처럼|까지|하고|부터|을|를|은|는|이|가|에|로|와|과)$/,''))
 const topic=tokens.find(w=>w.length>1&&!/^(저는|우리|나랑|저랑|그런데|근데|혹시|말야|사실|나는|오늘|갑자기|나도|내가|그냥|정말|진짜|어제|지금|아까|다시|같이|내일|여기|저기|하나|너무|하고|조금|당신|이거|이런|왜|뭐|무슨|어떤|어떻게)/.test(w))
 const subject=topic?'“'+topic.slice(0,18)+'”':''
 const more=voice.secret
 const text=folded(raw)
 if(/비가|비와|날씨|눈이와|춥|추워|덥|더워|바람이|우산/.test(text)){
  return send('weather',/덥|더워/.test(text)?tone('제법 더운 날이네요. 그늘을 찾아볼까요?','덥지? 잠깐 그늘에서 바람 좀 쐬자.'):tone('조금 더 가까이 와요. 제 쪽은 바람이 덜 들어요.','가까이 와. 내 쪽은 바람을 좀 피할 수 있어.'),{more:voice.hand})
 }
 if(/(선물|건넨다|건네|줄게|받아|여기있어|챙겨왔)/.test(text))return send('gift',tone('저한테 주는 거예요? 두 손으로 조심해서 받을게요.','나 주려고 챙겼어? 소중히 받을게.','내게 주는 것이오? 고이 받겠소.')+' '+voice.thanks,{more})
 if(/(살핀|둘러|관찰|주변|확인한|조사한|자세히보|찾아본|보여줘)/.test(text))return send('look',tone('눈에 들어오는 건 이거예요.','잘 봐.','이쪽을 보시오.')+'\n'+scene(),{more})
 if(/(학교|회사|친구|직장|엄마|아빠|가족|면접|시험|연애|남친|여친|수업|과제|출근|퇴근|일하다|헤어|공부)/.test(text)){
  const worry=text.match(/시험|면접|친구|직장|회사|학교|연애|가족|공부|수업|과제/)?.[0]||topic
  return send('life',address+(worry?worry.slice(0,18)+' ':'')+tone('이야기를 조금 더 듣고 싶어요. 오늘 무슨 일이 있었어요?','얘기 좀 더 해 줄래? 오늘 무슨 일 있었어?','이야기를 더 들려주겠소?'),{more:voice.care})
 }
 if(prev?.ask==='topic'&&/그래|그래서|맞아|때문|거든|그게|그러니까|그랬|응|그런데|했어|였어/.test(text)&&!/[?？]/.test(raw)&&!/어때|누구|뭐|어디|하자|할래/.test(text)){
  return send('listen',tone('아, 그래서 ','아, 그래서 ','그래서 ')+(prev.subject||'그')+tone(' 이야기를 꺼냈군요. 제가 같이 해 볼 수 있는 건 뭘까요?',' 얘길 꺼냈구나. 내가 뭘 해 주면 좋겠어?',' 이야기를 꺼냈군. 내가 어찌 도우면 되겠소?'),{more:voice.want})
 }
 if(/(하자|보자|할까|갈까|갈래|해볼래|해봐|해보자|해줄래|주세요|해줘|하겠|가자|한다|한다면|한다구|보낸다|든다|낸다|연다|간다|던진다|먹는다|준다|본다|한다)$/.test(text)||/^\*|^\(/.test(raw)){
  const plan=subject?subject+' '+tone('말이죠? ','말이지? ','말이오? '):''
  return send('idea',[plan+tone('좋은 생각이네요. 제가 어느 쪽을 맡을까요?','그거 재미있겠다. 난 뭘 맡으면 돼?','뜻밖의 수군. 내가 맡을 일이 있소?'),tone('제가 먼저 해 볼까요?','내가 먼저 해 볼까?','내가 먼저 해 보리까?')],{subject,ask:'topic',more:voice.hand})
 }
 if(/[?？]/.test(raw)||/(뭐야|뭔데|누구야|얼마야|알아|인가요|할래|나요|일까|돼요|입니까|겠어)$/.test(text)){
  return send('ask',[address+(subject?subject+' '+tone('말인가요? ','얘기야? ','말이오? '):'')+tone('제가 아는 건 여기까지예요. 지금 일과 어떤 관련이 있어요?','나도 그건 잘 몰라. 혹시 지금 일하고 관련 있어?','그것은 나도 모르겠군. 무슨 연유로 묻는 것이오?'),tone('어디서 들은 얘기인지 먼저 알려 줄래요?','어디서 들었어? 같이 생각해 보자.','어디서 그 이야기를 들었소?')],{subject,ask:'topic',more:scene()})
 }
 return send('topic',[(subject?subject+' '+tone('얘기군요. ','얘기구나. ','이야기군. '):address)+tone('어떤 일이 있었는지 조금만 더 들려줄래요?','무슨 일이 있었는지 더 얘기해 줘.','무슨 일이 있었는지 들려주시오.'),tone('그때 어떤 기분이었어요? 제가 더 듣고 싶어요.','그땐 기분이 어땠어? 더 듣고 싶어.','그때의 기분은 어땠소?'),tone('지금은 들어 주면 될까요, 아니면 같이 방법을 찾아볼까요?','지금은 같이 생각해 볼까? 아니면 그냥 들어 줄까?','함께 방법을 찾아볼까 하오.')],{subject,ask:'topic',more:voice.want})
}
