// Campaign state is saved separately from the old episode-based save. Each
// submitted message records both the resulting scene and a reversible snapshot.
const rescueIntro='밤 11시 48분, 청운역. 막차를 기다리다 3번 선로에 게이트가 열렸다. 지상으로 올라가는 셔터가 잠기고, 역무원의 다급한 무전이 들린다. “대합실에 두 명, 승강장 끝에 한 명이 갇혔어요.”\n\n구조대가 도착하기 전에 검은 마수가 승강장으로 올라올 기세다. F급 소환사인 나는 평소 훈련하던 방어 정령을 불렀다. 그런데 금빛 소환진에서 걸어 나온 건 은발의 여왕이었다.\n\n[고유 특성 · S급 여성 소환수와만 연결됩니다. 계약은 상대가 동의해야 성립합니다.]'
const rescueFirst='세리아예요. 빙결의 여왕이라 불리죠. 당신이 소환진 너머로 사람을 살려 달라고 한 말, 들었어요. 저기 검은 발톱 보여요? 제가 막는 동안 함께 세 사람을 빼낼 수 있어요.'
const rescueHook='막차가 끊기기 직전, 선로에 게이트가 열렸다. 갇힌 승객 세 명을 구하려고 소환진을 열었더니, S급 빙결의 여왕이 응답했다.'
const rescueCast=rescueRoster.map(person=>person.name)
const rescueVoice=index=>{
 const person=rescueRoster[index]
 const voice=person.voice||voices[person.voiceKey]
 return {...voice,who:voice.who||person.arrival}
}
const rescuePolite=index=>[0,3,6].includes(index)
const specialtyWords=[
 /얼려|얼리|엄호|막아/,
 /마수|괴물|시선|막아|시간|엄호/,
 /통로|대피로|출구|포탈|포털|길을|열어/,
 /지혈|치유(?!의성녀|사)|치료|부상|응급처치|살펴|아파/,
 /엄호|화살|견제|사격|쏴|쏜|쏘|저격|바람막/,
 /흔적|정찰|탐색|추적(?!자)|찾아|조사|기록|발자국/,
 /지탱|받쳐|받치|보호|엄호|엄폐|지켜|붕괴|방패(?!기사)|셔터/,
]
const rescueLocations=['승강장','역무실','대합실','개찰구','선로','지상','정거장 카페','강변','협회']
const rescueMissions=[
 {place:'청운역',threat:'선로의 마수',people:['대합실의 승객 두 명','승강장 끝의 승객 한 명'],sites:['대합실','승강장 끝'],firstCount:2,count:3,clue:'역무실 출입 기록에는 사고 직전 승인된 실험 번호가 찍혀 있다. 요청자는 협회 소환 연구팀이다.'},
 {place:'한강 구조선',threat:'선착장을 휘감은 물의 정령',people:['매표소의 직원 한 명','선착장 안쪽의 안내원과 승객'],sites:['매표소','선착장 안쪽'],firstCount:1,count:3,clue:'물에 떠밀려 온 실험 상자 안에 이름이 지워진 소환 계약서가 있었다.'},
 {place:'마포 기록 보관소',threat:'복도를 막은 거울 분신',people:['복도의 야간 경비원','지하의 기록 담당자'],sites:['복도','지하'],firstCount:1,count:2,clue:'기록에는 높은 등급의 소환수와 동의 없이 계약하려던 실험이 적혀 있다. 책임자 서명은 공란이다.'},
 {place:'서쪽 버스 차고지',threat:'버스 사이를 달리는 그림자 짐승',people:['정비실의 직원 두 명','막차의 기사 한 명'],sites:['정비실','막차 내부'],firstCount:2,count:3,clue:'마지막 블랙박스에 안전장치를 끄라고 지시한 무전이 남았다. 현장 증언을 받으면 협회에 제출할 수 있다.'},
]
const rescuePatient=/환자|다친(?:분|사람|승객)|부상자|리엘이(?:살핀|치료한|돌본)/
const rescueMovement=/구조|구해|대피|데려|데리러|데리고|모셔|옮겨|구출|업고|빼내|부축|살려/
const rescueQuestion=/어디(?:에)?있|어디(?:에)?갇|몇명|누가갇/
const rescueEnemy=/마수|마물|괴물|짐승|검은발톱|저놈|저녀석|저것|저거|분신|정령/
const rescueFight=/처리|정리|해치우|해치워|없애|잡아|잡을|잡자|잡고|잡는|처치|물리치|공격|쓰러뜨|제압|상대해|몰아내|쫓아내|베어/
const rescueSurprise=/^(?:오잉+|어라+|으잉+|엥+|헉+|헐+|와+|우와+|엇+|어엇+|뭐야|(?:진짜|정말)(?:요|로)?|뭔일(?:이야|이에요)?)$/
const warmDrink=/따뜻한.{0,10}마시|마시러|차한잔|차마시/
function newRescue(){
 return {active:true,turns:[],world:{mission:0,place:'승강장',risk:1,barrier:0,contact:false,route:'',saved:[],sealed:false,clues:[],trust:rescueRoster.map((_,index)=>index===0?1:0),present:[0],contracts:[],speaker:0,incidents:0,name:'',favorite:'',more:''}}
}
function rescueIntent(text){
 const compact=folded(text)
 // Treat a question about an action as dialogue. Invitations and polite requests can act.
 if(/^(아니요?|아뇨|싫어요?|거절|하지마세요?)$/.test(compact)||/하지(?:는)?말|하지(?:는)?마|안할래|안해도|지않|기싫|할생각없|말고다른|못하겠/.test(compact))return 'decline'
 if(/아이[씨시]|아[씨시]$|미치겠|미치겠다|답답해|짜증|열받|왜이래/.test(compact))return 'frustrated'
 if(rescueSurprise.test(compact)||/^[😮😲😳❗!?？\s]+$/u.test(text))return 'surprised'
 if(/^(?:제발|그럼|이제|그냥)?(?:그냥(?:좀)?해|알아서(?:좀)?해|네가해|맡길게|그대로해|진행해|어서해|빨리해)(?:주세요|줘|요)?$/.test(compact))return 'delegate'
 if(/^(응|네|좋아|그래|그래요|알겠어|알겠어요|그러자|부탁해|그래줘|ㅇㅋ|ㅇㅇ|ㄱㄱ)$/.test(compact))return 'agree'
 if(warmDrink.test(compact))return 'outing'
 if(rescueQuestion.test(compact)||/왜|누구야|무슨뜻|어떻게|있나요|가능해|할수있|열수있|갈수있|구할수있|갈수없|할거야|(?:처리|공격|처치|제압)해도|잡아도|잡을수/.test(compact))return 'talk'
 if(/현장(으로)?돌아|다시들어가|역(으로)?돌아|현장으로복귀/.test(compact))return 'return'
 if(/게이트|균열/.test(compact)&&/궤적|관찰/.test(compact))return 'search'
 const patterns={
  sign:/정식계약|계약(하자|해|한다|을맺|맺|할게)|동료가되/,
  summon:/소환(하|해|한|할|진을열)|불러(줘|오|낸)|부른다|^((검성)?연화|베라|마녀|세리아)(야|님)?(와|나와|소환|불러)$|나와줘|와줄래|소환할게/,
  leave:/철수|후퇴|혼자(라도)?나가|일단나가|지상으로나|도망|돌아가|여기서나가/,
  intercom:/무전|방송|확성기|소리쳐|목소리|들이니|들리세요|여기요|대답해|연락해|신고|지원(을)?요청/,
  report:/제출|공개|고발|협회에(알|제보|보고)|증언/,
  search:/살펴|둘러|찾아|추적|기록|조사|확인|흔적|단서|들여다|수색|관찰|뛰어간|향한다|들어간|이동|쪽으로가|걸어간/,
  save:/구해|구조|구하|구출|데려|데리러|데리고|모셔|옮겨|업고|대피|부축|빼내|끌어내|탈출시|구한다|밖으로보|끌고|살려|피신/,
  path:/셔터|출구|통로|비상구|열쇠|문을열|문열|포털|포탈|문을만들|공간을열|우회로|잠금|천장|길을내/,
  shield:/막아|가로막|유인|미끼|벽|방어|보호|엄호|얼려|얼린|묶어|떼어놓|시선|결계|시간을벌/,
  seal:/봉인|닫아|닫는다|게이트를닫|균열을닫|핵을봉/,
  strike:/공격|쓰러뜨|물리치|베어|벤다|싸우|싸워|죽여|처치|제압|공략|핵을부|해치워|해치우/,
  newJob:/출동|구조요청(을받|받)|일거리|의뢰받|다시구조/,
  stay:/쉬자|쉬어|앉아|기다려|기다린|눈감|지켜본|턴을넘|^대기$|^다음$/,
  outing:/카페|밥먹|먹으러|같이먹|먹자|산책|강변|데이트|커피|저녁먹|식사/,
 }
 if(/(?:다음|새(?:로운)?)(?:구조)?(?:의뢰|임무|사건)/.test(compact))return 'newJob'
 if(/대피로|출구|통로|비상구|셔터/.test(compact)&&/뚫|만들|확보|열|부숴|해제|찾/.test(compact)&&!/데려|데리고|모셔|옮겨|업고|빼내|구출|구조하|전원구|대피시/.test(compact))return 'path'
 if(/게이트|균열/.test(compact)&&/봉인|닫/.test(compact)&&!/사람부터|승객부터/.test(compact))return 'seal'
 if((/승객|사람|직원|안내원|대피|구조|부축|전원|모두/.test(compact)||rescuePatient.test(compact))&&rescueMovement.test(compact)&&!/부터(살펴|확인|조사)/.test(compact))return 'save'
 if(rescueEnemy.test(compact)&&rescueFight.test(compact))return 'strike'
 if(rescueEnemy.test(compact)&&/붙들어|못움직|움직이지못|얼음으로가둬/.test(compact))return 'shield'
 for(const [kind,test] of Object.entries(patterns))if(test.test(compact))return kind
 return 'talk'
}
function rescueTurn(old,raw){
 const clauses=raw.trim().split(/(?<=[.!?。！？])\s+|\n+/).filter(Boolean)
 if(clauses.length===2){
  const [first,second]=clauses
  const addressed=namedSummons(first)
  const action=rescueIntent(first)
  if(addressed.every(actor=>old.present.includes(actor))&&['path','shield','strike'].includes(action)&&rescueIntent(second)==='save'){
   const support=rescueStep(old,first)
   const rescued=rescueStep(support.world,second)
   return {world:rescued.world,lines:[...support.lines,...rescued.lines]}
  }
 }
 return rescueStep(old,raw)
}
function rescueStep(old,raw){
 const w=structuredClone(old)
 delete w.clarifying
 const text=folded(raw)
 const names=namedSummons(raw)
 const named=names[0]??-1
 const selected=named<0?w.speaker:named
 const present=w.present.includes(selected)
 let speaker=present?selected:w.speaker
 let intent=rescueIntent(raw)
 const invitations=requestedSummons(raw)
 if(invitations.length&&intent!=='decline')intent='summon'
 const m=rescueMissions[w.mission%rescueMissions.length]
 const signal=rescueSignals[w.mission%rescueSignals.length]
 const signalTarget=m.count-1
 const signalAction=rescueSignalAction(text)
 const left=()=>m.count-w.saved.length
 const remaining=()=>Array.from({length:m.count},(_,index)=>index).filter(index=>!w.saved.includes(index))
 const rescueSite=index=>m.sites[index<m.firstCount?0:1]
 const secondLocation=/승강장끝|승강장쪽|끝쪽|선로쪽|선착장안쪽|안내원|지하|기사/
 const pointToLast=secondLocation.test(text)
 const frame=w.saved.length===m.count?'여유':'위험'
 const threatActive=()=>!w.sealed&&!w.threatStopped
 const lines=[]
 const speak=(line,who=speaker,art=null)=>lines.push({line,who,art})
 const tell=(line,art=null)=>lines.push({line,art})
 const end=()=>{
  if(w.route&&(!old.route||intent==='path')&&!w.signal&&!w.saved.includes(signalTarget)){
   w.signal='seen'
   w.contact=true
   tell(signal.appears)
  }
  w.speaker=speaker
  return {world:w,lines}
 }
 const tick=()=>{
  if(!threatActive()||w.place==='지상'||w.saved.length===m.count)return
  if(w.barrier>0){w.barrier--;return}
  w.risk=Math.min(6,w.risk+1)
  if(w.risk===3)tell(m.threat+' 쪽에서 소리가 가까워진다. 승객 쪽으로 가는 길이 좁아진다.')
  if(w.risk===5)tell('검은 기운이 출입구까지 번진다. 시선을 돌리거나 다른 통로를 만들면 이동할 틈이 생긴다.')
 }
 const setSafe=()=>{
  if(w.saved.length===m.count){
   tell('세찬 바깥 공기가 밀려온다. '+m.place+'에 고립됐던 '+m.count+'명 모두 안전선 밖으로 나왔다.')
   speak(w.sealed?'안쪽도 조용해졌어요. 이제 여기서부터는 우리 마음대로 정해요.':'이제 사람 걱정은 덜었어요. 게이트를 확인하러 돌아가도 되고, 저와 잠깐 숨을 돌려도 돼요.',0)
  }
 }
 const reset=(symbol)=>{
  w.mission++;w.incidents++
  w.place='현장 입구';w.treated=false;w.risk=1;w.barrier=0;w.contact=false;w.route='';w.saved=[];w.sealed=false
  delete w.treatedTarget
  delete w.focusedRescue
  delete w.lastRescued
  delete w.signal
  delete w.threatStopped
  const site=rescueMissions[w.mission%rescueMissions.length]
  tell('새 구조 요청 · '+site.place+'\n'+site.people.join('과 ')+'이 연락을 기다린다. 안쪽에는 '+site.threat+'이 보인다.')
  speak(symbol,0)
 }
 if(intent==='surprised'){
  if(w.signal==='seen'||w.signal==='answered')speak('저도 봤어요. 저 신호, 누군가 안에서 보내고 있어요.',0)
  else if(w.threatStopped&&!w.sealed)speak('멈췄어요. 발톱 소리도 그쳤고요. 잘 보세요. 선로 쪽 게이트는 아직 열려 있어요.',0)
  else if(w.sealed)speak('저도 이렇게 조용해질 줄 몰랐어요. 이제 숨 좀 돌려요.',0)
  else speak(old.lastTopic==='surprised'?'괜찮아요. 어디가 걸리는지 알면 제가 같이 살펴볼게요.':'놀라셨죠. 저도 저 검은 발톱이 움직이는 걸 봤어요. 이쪽에 붙어 있으면 돼요.',0)
  w.lastTopic='surprised'
  return end()
 }
 if(intent==='frustrated'){
  const left=m.count-w.saved.length
  const same=w.lastTopic==='frustrated'
  w.lastTopic='frustrated'
  if(left){
   speak(same?'잠깐 숨 돌려요. 남은 '+left+'명은 제가 위치부터 확인해 볼게요.':'급한데 말이 엇갈려서 답답하셨겠어요. 아직 '+left+'명이 안에 있어요. 제가 구조를 맡아도 돼요.',0)
  }else{
   speak('많이 답답했겠어요. 사람들은 전원 안전해요. 잠깐 쉬어도 괜찮아요.',0)
  }
  return end()
 }
 if(intent==='delegate'){
  if(w.pending)intent=w.pending
  else if(w.saved.length<m.count)intent='save'
  else if(!w.sealed)intent='seal'
  else{speak('필요한 조치는 마쳤어요. 제가 구조대에 마지막으로 확인하고 올게요.',0);return end()}
 }
 if(intent==='agree'&&w.pending)intent=w.pending
 if(intent!=='talk'&&intent!=='agree')delete w.pending
 const specialty=index=>{
  if(index===3){
   if(w.treated){speak('응급처치는 마쳤어요. 환자들은 걸음을 옮길 수 있어요.',3);return}
   if(w.saved.length===m.count){speak('안전선에 있는 분들을 다시 살펴볼게요.',3);return}
   w.treated=true
   w.treatedTarget=remaining().includes(w.focusedRescue)?w.focusedRescue:remaining().at(-1)
   w.contact=true
   tell('리엘이 다친 승객의 발목을 고정하고 통증을 가라앉혔다. '+m.people.join(', ')+'의 위치가 확인됐다.')
   speak('상태를 확인했어요. 부축할 분 곁에 제가 붙을게요.',3)
   return
  }
  if(index===4){
   if(!threatActive()){speak('적은 물러났어. 활은 내려 둘게.',4);return}
   w.barrier=Math.max(w.barrier,4)
   w.risk=Math.max(0,w.risk-2)
   tell('카린의 바람 화살이 먼 거리에서 마수를 밀어냈다. 접근할 길이 열렸다.')
   speak('저놈 시선은 내 쪽이야. 너희는 움직여!',4)
   return
  }
  if(index===5){
   w.contact=true
   const hasClue=w.clues.includes(w.mission)
   if(!hasClue)w.clues.push(w.mission)
   tell('유라가 어둠에 남은 발자국을 따라 '+m.people.join(', ')+'을 찾아냈다.'+(!hasClue?' '+m.clue:''))
   speak('발자국과 목소리가 일치해. 이 길을 기억해 둬.',5)
   return
  }
  if(index===6){
   w.barrier=Math.max(w.barrier,5)
   w.risk=Math.max(0,w.risk-1)
   if(!w.route)w.route='노엘이 지탱하는 대피로'
   tell('노엘이 강철 방패를 펼쳐 휘어진 출입구를 받쳤다. 안전선으로 이어지는 통로가 확보됐다.')
   speak('사람이 다 지나갈 때까지 제가 여기 서 있겠습니다.',6)
  }
 }
 if(/(소환(가능|할수있|목록|명단|리스트)|누구.{0,7}(소환|불러|부를)|다른소환수|소환수(는)?(누구|목록|명단|리스트)|소환수.{0,6}몇명)/.test(text)&&!invitations.length){
  speak('소환진에 이름이 일곱 개 떠 있어요. '+rescueRoster.map(person=>person.name+'('+person.role+')').join(' · ')+'. 이름을 불러 요청해 보세요.',0)
  return end()
 }
 if(intent==='summon'){
  const targets=invitations.length?invitations:(named>=0?[named]:[])
  if(!targets.length){
   speak('누구를 부를까요? 소환진에 연결된 이름은 '+rescueCast.join(', ')+'예요.',0)
   return end()
  }
  for(const index of targets){
   speaker=index
   if(w.present.includes(index)){
    speak(rescuePolite(index)?'이미 곁에 있어요. 말씀하세요.':'여기 있어. 무슨 일이야?')
   }else{
    w.present.push(index)
    w.trust[index]=1
    tell('소환진에 '+rescueCast[index]+'의 이름이 빛난다. 요청을 받은 이가 스스로 응해 걸어 나왔다.')
    speak(rescueRoster[index].arrival,index,index<3?['cast',index]:['reinforcements',index-3])
   }
   if(specialtyWords[index].test(text)&&index>=3)specialty(index)
   if(specialtyWords[index].test(text)&&index===2){w.route='베라의 통로';tell('베라가 안전선까지 이어지는 통로를 열었다.', ['cast',5])}
   if(specialtyWords[index].test(text)&&index===1){w.barrier=3;w.risk=Math.max(0,w.risk-2);tell('연화가 검으로 바닥을 쳐 마수의 시선을 끈다.', ['cast',4])}
  }
  return end()
 }
 if(!present){
  const person=rescueRoster[selected]
  speak(person.name+'는 아직 여기 없어요. '+person.role+'이고, '+person.ability+' 소환진에 이름을 불러 보세요.',0)
  return end()
 }
 if(w.signal==='rescued'&&signal.testimony&&intent!=='decline'&&rescueWitnessQuestion(text)){
  speak(signal.testimony,'승객')
  return end()
 }
 if(w.signal&&intent!=='decline'&&['look','answer'].includes(signalAction)){
  const response=rescueSignalReply(signal,w.signal,signalAction)
  if(w.signal!=='rescued'){
   w.focusedRescue=signalTarget
   if(signalAction==='answer')w.signal='answered'
  }
  speak(response.line,response.who)
  return end()
 }
 if(!['decline','save','strike','seal'].includes(intent)&&speaker>=3&&specialtyWords[speaker].test(text)&&!/\?|？/.test(raw)&&!/(왜|뭐야|누구|능력이뭐|도움이돼|할수있어|가능해|안(?:치료|막아|해))/.test(text)){
  specialty(speaker)
  w.trust[speaker]++
  return end()
 }
 if(intent==='intercom'||/역무원|구조대원/.test(text)&&/대화|말을걸|연결|물어|안녕|듣/.test(text)){
  const npc=/구조대원|구조대에|지원요청/.test(text)?'구조대원':'역무원'
  if(w.saved.length===m.count){
   speak(/현장|남았|뭐가/.test(text)?(w.sealed?'전원 무사합니다. 사고 기록이 역무실에 남아 있을 겁니다. 필요하면 확인해 보세요.':'전원 무사합니다. 선로에 열린 게이트는 아직 확인해야 합니다.'):'안전선에서 인원 확인 끝났습니다. 전원 무사해요.',npc)
   return end()
  }
  if(pointToLast&&/먼저|부터|부탁/.test(text)&&remaining().includes(m.count-1)){
   w.contact=true;w.focusedRescue=m.count-1
   speak('들립니다. '+m.people.at(-1)+' 쪽으로 무전하겠습니다. 그쪽부터 봐 주세요.',npc)
   return end()
  }
  if(w.contact){speak('아직 같은 위치에서 기다리고 있습니다. '+m.people.join(', ')+'.',npc);return end()}
  w.contact=true
  speak('들립니다. '+m.people.join(', ')+'이 아직 안에 있습니다. 더 움직이지 말고 기다리라고 전해 둘게요.',npc)
  speak('이제 찾아갈 방향을 알겠어요. 먼저 누구한테 갈지 정해요.',0)
  return end()
 }
 if(intent==='report'){
  speak(w.clues.length?'기록을 전달했어요. 우리가 본 일은 접수 번호와 함께 남았어요. 증언할 사람이 필요하면 제가 갈게요.':'지금 가진 건 우리 목격담이에요. 기록이나 증언을 찾으면 함께 제출하죠.',0)
  return end()
 }
 if(intent==='search'){
  const place=rescueLocations.find(x=>text.includes(x))
  if(place)w.place=place
  if(/증거|기록|실험|역무실|보관소|추적|단서/.test(text)&&!w.clues.includes(w.mission)){
   w.clues.push(w.mission);tell(m.clue)
  }else if(!w.contact&&w.saved.length<m.count){
   w.contact=true;tell('불 꺼진 쪽에서 손전등이 두 번 깜빡인다. '+m.people.join(', ')+'. 위치가 보인다.')
  }else if(w.saved.length===m.count)speak(w.clues.includes(w.mission)?'이 근처에서 찾은 기록은 챙겨 뒀어요. 현장을 더 둘러볼까요?':'이제 섣불리 덮기 전에 위험이 시작된 곳을 조사할 수 있어요.',0)
  else speak('고립된 사람들은 아직 같은 위치예요. '+(w.route?'이미 확보한 통로로 접근할 수 있어요.':'직접 데리러 가거나 길을 먼저 열어 볼 수 있어요.'),0)
  return end()
 }
 if(intent==='path'){
  if(w.route){speak(w.route+'는 아직 열려 있어요. 지금 사람들을 그쪽으로 보낼 수 있어요.',0);return end()}
  if(speaker===2){w.route='베라의 통로';tell('베라가 공중에 손잡이를 그렸다. 벽 너머의 안전선과 이쪽이 한 걸음으로 이어졌다.', ['cast',5]);speak('열어 놨어. 뛰지 않아도 돼. 한 명씩 나랑 걸어가자.')}
  else if(speaker===1){w.route='연화가 연 비상로';tell('연화가 바깥으로 이어지는 비상문의 뒤틀린 경첩만 베었다.', ['cast',4]);speak('사람이 다치면 길 뚫은 보람이 없잖아. 잘린 데는 내가 막고 있을게.')}
  else if(/셔터|문|출구/.test(text)){w.route='지상 비상통로';tell('세리아가 휘어진 셔터의 틈을 얼음으로 받쳤다. 사람 한 명이 지나갈 공간이 생겼다.');speak('지금부터 제가 받치고 있을게요. 손잡이는 잡지 마요. 얼어붙었어요.',0)}
  else{w.route='직원용 우회로';tell('안내도에 직원용 우회로가 표시돼 있다. 낮고 좁지만 안전선으로 이어진다.');speak('제가 마지막에 지나갈게요. 앞에서 사람들 손을 잡아 주세요.',0)}
  return end()
 }
 if(intent==='shield'){
  if(!threatActive()){speak('이쪽에서 움직이는 기척은 없어요. 제가 사람들 있는 쪽을 지켜볼게요.',0);return end()}
  w.barrier=3;w.risk=Math.max(0,w.risk-2)
  if(speaker===1){tell('연화가 검집으로 기둥을 두드린다. 마수가 소리 쪽으로 몸을 돌렸다.', ['cast',4]);speak('내가 보고 있을게. 지금이라면 저쪽까지 갈 수 있어.')}
  else if(speaker===2){tell('검은 발톱이 베라가 연 빈 공간 속으로 빠진다.', ['cast',5]);speak('문을 오래 붙들고 있진 못해. 그래도 두어 번 오갈 시간이야.')}
  else{tell('투명한 얼음벽이 선로와 승객 사이를 가른다.', ['quest',0]);speak('발톱은 여기서 막을게요. 지금 움직일 수 있어요.',0)}
  return end()
 }
 if(intent==='save'){
  // Apply a companion's cover when the player names it as part of the rescue.
  if(/막는동안|엄호(하는동안|해줘)|시선을(끄는동안|끌어)|얼리는동안/.test(text)){
   w.barrier=3
   w.risk=Math.max(0,w.risk-2)
   tell(rescueCast[speaker]+'의 엄호로 승객에게 접근할 시간이 생겼다.')
  }
  if(/(공간문|포털|통로).{0,5}(통해|이용해|열어서|열고)/.test(text)&&w.present.includes(2)&&!w.route){
   w.route='베라의 통로'
   speak('연결했어. 이 문으로 보내면 안전선 밖이야.',2,['cast',5])
  }
  if(w.saved.length===m.count){speak('안전선 인원 확인했습니다. 남은 실종자는 없습니다.','역무원');return end()}
  const candidates=remaining()
  const total=/모두|전원|세명|두분|셋다|둘다|한꺼번|한명도|전부|나머지|다(?:밖으로|데리|데려|구해|구조|대피|옮겨)/.test(text)
  const followsSignal=w.signal&&signalAction==='save'
  const pointToFirst=text.includes(folded(m.sites[0]))
  const refersToPassenger=/^(?:그분|그사람|아까그분)(?:은|을|이|부터|제가|내가)/.test(text)
  const alreadyRescued=w.saved.includes(w.lastRescued)&&(w.focusedRescue==null||w.focusedRescue===w.lastRescued)
  if(!total&&(followsSignal?w.signal==='rescued':refersToPassenger&&alreadyRescued)){
   speak('그분은 이미 안전선 밖에 있어요. 안에 남은 분은 '+left()+'명이에요.',0)
   return end()
  }
  let focused=w.focusedRescue
  if(followsSignal)focused=signalTarget
  else if(pointToLast)focused=candidates.findLast(index=>index>=m.firstCount)
  else if(pointToFirst)focused=candidates.find(index=>index<m.firstCount)
  else if(rescuePatient.test(text))focused=w.treatedTarget??focused
  const target=candidates.includes(focused)?focused:candidates[0]
  const canAll=(w.route||w.barrier||!threatActive())&&total
  const targets=canAll?candidates:[target]
  if(!w.contact){w.contact=true;tell('목소리를 따라가자 '+m.people.join('과 ')+'의 위치가 확인됐다.')}
  if(!w.barrier&&w.risk>=4&&!w.route&&threatActive()){
   w.risk=2;w.barrier=1
   tell('마수가 길목을 덮쳤다. 세리아가 순간적으로 얼음 난간을 세워 한 사람이 지나갈 틈을 만든다.')
  }
  w.saved.push(...targets)
  w.lastRescued=targets.length===1?target:null
  if(w.lastRescued!==null)w.focusedRescue=w.lastRescued
  const movement=targets.length===1?rescueSite(target)+'에서 한 명을 ':targets.length+'명을 '
  const route=w.route?'확보한 통로를':'직원용 계단을'
  tell((targets.includes(w.treatedTarget)?'리엘에게 응급처치를 받은 사람을 부축했다. ':'')+movement+route+' 따라 안전선 밖으로 옮겼다.'+(left()?' 아직 '+left()+'명이 안에 있다.':''))
  if(w.signal&&targets.includes(signalTarget)){
   w.signal='rescued'
   if(signal.after)tell(signal.after)
  }
  w.trust[speaker]++;tick();setSafe();return end()
 }
 if(intent==='strike'){
  if(!threatActive()){
   speak(w.sealed?'게이트가 닫힌 뒤로 움직이는 기척은 없어요.':'이미 움직이지 못해요. 게이트 쪽은 제가 계속 보고 있을게요.',0)
   return end()
  }
  if(speaker===3){speak('제 힘은 다친 사람을 돌보는 데 쓸 수 있어요. 여기서 부상자를 확인하는 동안 세리아에게 선로를 맡기죠.',3);return end()}
  const moves=[
   '세리아가 손을 뻗자 바닥의 얼음이 발밑을 휘감는다.',
   '연화가 검으로 달려드는 상대를 쳐낸다.',
   '베라가 공간을 접어 달려드는 상대를 선로 반대편으로 밀어낸다.',
   '',
   '카린이 바람을 실은 화살로 상대를 벽 쪽으로 밀어붙인다.',
   '유라가 그림자 사이를 돌아 발밑에서 균형을 무너뜨린다.',
   '노엘이 방패로 돌진을 받아내고, 밀려난 상대를 바닥 쪽으로 눌러 버틴다.'
  ]
  const playerActs=/^(?:제가|내가|나는|저는)/.test(text)&&!/해줘|주세요|해주실/.test(text)
  tell(playerActs?'공격이 닿자 날아들던 상대가 중심을 잃고 뒤로 밀린다.':moves[speaker])
  if(w.risk>=4&&!w.barrier&&!w.route){
   w.barrier=2;w.risk=2
   tell('잠깐 반격이 끊긴 틈으로 바닥의 검은 균열이 드러난다.')
   speak('보이죠? 저 균열에서 힘을 끌어오고 있어요. 다음에 움직이기 전에 막을 수 있어요.',0)
   return end()
  }
  w.threatStopped=true;w.risk=0
  tell('한 번 더 발버둥 치던 '+m.threat+' 쪽에서 소리가 뚝 끊긴다. 게이트의 검은 빛은 선로 끝에 그대로 남아 있다.')
  speak(left()?'움직임을 멈췄어요. 이제 저쪽에서 승객들이 내는 소리가 들려요.':'움직임을 멈췄어요. 게이트 가장자리도 이제 확인할 수 있겠어요.',0)
  return end()
 }
 if(intent==='seal'){
  if(w.sealed){speak('게이트는 닫혔어요. 그 자리에도 다시 사람이 다닐 수 있어요.',0);return end()}
  if(w.saved.length<m.count&&w.risk>2&&!w.route&&!w.barrier){
   w.barrier=2;speak('지금 닫으면 안쪽 길까지 끊길 수 있어요. 제가 입구만 얼려 둘게요. 사람들부터 옮길 틈은 생겼어요.',0)
   return end()
  }
  w.sealed=true;w.risk=0
  tell((w.threatStopped?'선로 끝에 남은 검은 기운이 안으로 빨려 들어간다. ':'연결 고리가 끊기자 마수가 힘을 잃는다. ')+'금이 간 게이트가 가느다란 빛을 남기고 닫혔다.', ['clues',15])
  speak(w.saved.length<m.count?'게이트가 닫혔어요. 우리 쪽에 남은 사람은 평소 통로로 데리고 나갈 수 있어요.':'이제 진짜 끝났네요. 덕분에 손을 녹일 시간이 생겼어요.',0)
  return end()
 }
 if(intent==='sign'){
  if(w.contracts.includes(speaker)){speak(rescuePolite(speaker)?'이미 동의했어요. 필요할 때 제 이름을 불러 주세요.':'이미 네 편이야. 다시 도장 찍을 필요 없어.');return end()}
  if(w.trust[speaker]<2){
   speak(rescuePolite(speaker)?'오늘은 먼저 같이 움직여 보고 싶어요. 서로 어떤 사람인지 알게 되면 그때 제대로 대답할게요.':'내 이름부터 제대로 알아 둬. 같이 한 번 움직여 보고 계약 얘기하자.')
   return end()
  }
  w.contracts.push(speaker)
  speak(rescuePolite(speaker)?'좋아요. 명령에는 거절할 수 있고, 도움에는 대답할게요. 그 조건이라면 기꺼이 서명하죠.':'좋아. 네가 문을 열면 내가 가고 싶은 날 갈게. 친구로서 하는 계약이다.')
  tell(rescueCast[speaker]+'와 정식 계약이 성립했다.')
  return end()
 }
 if(intent==='return'){
  w.place=m.place
  speak(w.route?'다시 들어왔어요. '+w.route+'는 여전히 열려 있어요.':'현장에 돌아왔어요. 사람들 위치는 제가 다시 확인할게요.',0)
  return end()
 }
 if(intent==='leave'){
  w.place='지상'
  tell('직원용 계단을 따라 바깥으로 나왔다. '+(w.saved.length<m.count?m.count-w.saved.length+'명은 아직 안에 있다.':'구조된 사람들이 응급 담요를 두르고 앉아 있다.'))
  speak(w.saved.length<m.count?'지치면 숨부터 돌려요. 현장 위치와 인원은 구조대에도 넘겨 뒀어요.':'이렇게 조용할 줄 몰랐네요. 잠깐만 더 같이 걸어요.',0)
  return end()
 }
 if(intent==='newJob'){
  if(w.saved.length<m.count&&w.place!=='지상'){speak('새 의뢰 연락도 들어왔어요. 지금 위치의 구조 요청은 '+(m.count-w.saved.length)+'명 남아 있어요.',0);return end()}
  reset('이번 현장은 어떤 방식으로 들어갈지 먼저 봐요. 같이 갈게요.');return end()
 }
 if(intent==='outing'||intent==='stay'&&(frame==='여유'||w.place==='지상')){
  if(frame==='위험'){
   speak('좋아요. 정신이 가라앉을 때까지 잠깐 여기 있을게요. '+(w.barrier?'얼음은 조금 더 버텨요.':'지금 위치는 마수 눈에 안 띄어요.'),0)
  }else{
   const outing=/산책|강변/.test(text)?'강변':'정거장 카페'
   w.place=outing;w.trust[speaker]++
   const v=rescueVoice(speaker)
   tell(outing==='강변'?'강바람이 낮아졌다. 역 쪽 사이렌 소리도 멀어져 간다.':'카페 창가에 앉자 늦은 시간에도 따뜻한 잔이 나왔다.')
   if(warmDrink.test(text))speak(rescuePolite(speaker)?'따뜻한 유자차로 할게요. 이제야 손끝에 감각이 돌아오는 것 같아요.':'따뜻한 차 좋지. 여기선 좀 오래 앉아 있어도 되겠어.')
   else speak(outing==='강변'?v.want:'오늘은 '+v.food+(rescuePolite(speaker)?' 생각이 나요. 조금 더 얘기하다 갈까요?':' 먹고 싶다. 넌 어때?'))
  }
  return end()
 }
 if(intent==='stay'){tick();speak(!threatActive()?'잠깐 이대로 있어요. 이제 발톱 소리도 들리지 않네요.':w.risk>=3?'저쪽에서 발톱 소리가 나요. 제가 먼저 사람들 있는 쪽을 볼게요.':'여기서 목소리를 낮춰요. 사람들 있는 방향에서 발소리가 들려요.',0);return end()}
 if(intent==='decline'){
  w.pending=''
  if(!old.lastTopic&&old.risk===1&&!old.contact&&!old.route&&!old.saved.length&&old.mission===0){
   speak('알겠어요. 지금 움직일 필요는 없어요. 제가 선로를 볼 테니, 먼저 상황을 살피거나 다른 방법을 말해 줘요.',0)
   return end()
  }
  speak(w.saved.length<m.count?'좋아요. 그 방법은 접어 둘게요. 저는 여기서 선로 쪽을 지켜볼 테니 원하는 대로 해요.':'괜찮아요. 무슨 얘기를 더 할지, 어디로 갈지는 우리가 정하면 돼요.',0)
  return end()
 }
 if(intent==='talk'&&left()&&rescueQuestion.test(text)){
  const locations=m.sites.map(site=>{
   const count=remaining().filter(index=>rescueSite(index)===site).length
   return count?site+'에 '+count+'명':''
  }).filter(Boolean)
  speak('무전에서 확인했어요. '+locations.join(', ')+'이 아직 안에 있어요.',0)
  return end()
 }
 if(intent==='talk'&&/게이트|균열/.test(text)&&/어떻게|뭐|할까요|위험/.test(text)&&!left()){
  speak(w.sealed?'게이트는 이미 닫혔어요. 남은 건 열리기 직전의 기록을 확인하는 일이에요.':'승객은 전원 대피했어요. 제가 게이트 가장자리를 식히면 통로를 안전하게 닫을 수 있어요.',0)
  return end()
 }
 if(intent==='talk'&&rescueEnemy.test(text)&&rescueFight.test(text)){
  speak(threatActive()?'먼저 발을 얼리면 움직임을 막을 수 있어요. 그렇게 하면 사람들한테 다가갈 틈도 생겨요.':'지금은 움직이지 않아요. '+(w.sealed?'게이트도 닫혔어요.':'게이트 쪽에서만 아직 빛이 새고 있어요.'),0)
  return end()
 }
 if(/^(?:근데|그런데)?(?:이게|지금|여기서)?(?:뭔지모르겠|뭐하는거|뭘해야|뭐해야|무슨일|무슨상황)/.test(text)){
  speak(left()?m.place+'에서 게이트가 열려 '+left()+'명이 고립됐어요. '+(threatActive()?'방금 선로에서 본 건 그 게이트에서 나온 마수예요.':'지금 마수는 움직이지 않아요.'):'승객은 모두 대피했어요. '+(w.sealed?'게이트도 닫혔어요.':'게이트가 아직 열려 있어요.'),0)
  return end()
 }
 if(left()&&/지금뭐|뭐(를|부터|하면|해야)|목표|상황|마수(가)?어디|게이트(가)?어디/.test(text)){
  speak(m.place+'에 '+(m.count-w.saved.length)+'명이 남아 있어요. '+(w.contact?m.people.join(', ')+'에 있었죠.':'무전으로 위치부터 확인할 수 있어요.')+' '+(w.route?w.route+'가 열려 있어요.':'바깥으로 나가는 길이 막혀 있어요.'),0)
  w.more='제가 적을 막는 동안 당신이 사람을 직접 데리러 가도 돼요. 다른 방법을 생각해 뒀다면 들려줘요.'
  return end()
 }
 if(/왜|어떻게|더말|더알려/.test(text)&&w.more&&text.length<13){speak(w.more);w.more='';return end()}
 const given=playerName(raw)
 if(given){
  w.name=given;w.trust[speaker]++
  speak(given+(rescuePolite(speaker)?' 님, 기억할게요. 다음엔 이름부터 부를게요.':', 기억했어. 나중에 또 물어봐.'))
  return end()
 }
 if(/(내|제)(이름|별명)|나를?뭐라고부/.test(text)){speak(w.name?w.name+(rescuePolite(speaker)?' 님, 맞죠? 처음 소개할 때 기억해 뒀어요.':'. 기억하고 있지.'):'아직 어떤 이름으로 부르면 좋을지 못 들었어요.');return end()}
 const like=preference(raw,false)
 if(like){w.favorite=like;speak(like+(rescuePolite(speaker)?' 좋아하시는군요. 기억해 둘게요.':' 좋아하는구나. 다음에 같이 먹자.'));return end()}
 if(/내가뭘좋아|좋아하는음식기억|내취향/.test(text)){speak(w.favorite?w.favorite+' 좋아한다고 했죠.':'아직 어떤 걸 좋아하는지 못 들었어요.');return end()}
 const v=rescueVoice(speaker)
 const beats=[
  [/왜(왔|여기|응|나를)|f급|에프급|등급|왜여자|미녀만|소환능력/,speaker===0?'소환룬이 등급을 묻지 않았어요. “저 사람들을 살리고 싶다”는 마음이 먼저 전해졌죠. 그 요청을 제가 고른 거예요.':v.who,v.why],
  [/이름|누구|정체|직업|소개/,v.who,v.want],
  [/힘들|슬퍼|지쳤|아파|외로|그만/,v.care,v.hand],
  [/안무서|괜찮을|믿을|도와줄|지켜줄/,v.thanks,v.want],
  [/무서|겁나|두려|불안|떨/,v.fear,v.care],
  [/고마|감사|덕분/,v.thanks,v.want],
  [/좋아해|사랑해|보고싶|설레|사귀/,v.love,v.why],
  [/손잡|손을잡|기대|안아|포옹/,v.hand,v.care],
  [/뭐먹|배고|좋아하는음식|취향/,v.food+(rescuePolite(speaker)?' 좋아해요.':' 좋아해.'),v.secret],
  [/안녕|반가|ㅎㅇ|처음/,v.hello,v.who],
  [/비밀|취미|심심|재밌/,v.secret,v.why],
  [/능력|마법|스킬|할줄/,rescueRoster[speaker].ability,v.want],
 ]
 const topic=beats.find(([pattern])=>pattern.test(text))
 if(topic){
  const already=w.lastTopic===topic[0].source
  speak(already?topic[2]:topic[1]);w.lastTopic=topic[0].source;w.more=topic[2];w.trust[speaker]=Math.min(w.trust[speaker]+1,10)
  return end()
 }
 if(intent==='agree'){
  if(w.saved.length===m.count){speak('좋아요. 잠깐 이렇게 있어요. 다음에 뭘 하고 싶은지도 듣고 싶어요.',0)}
  else{w.pending='shield';speak('그럼 제가 선로 쪽을 막아도 될까요? 당신이 따로 구상한 방법이 있으면 그걸 들을게요.',0)}
  return end()
 }
 w.clarifying=(Number(old.clarifying)||0)+1
 if(w.clarifying%3===2){
  const detail=w.signal==='seen'?m.sites[1]+' 쪽에서 신호가 다시 보여요.':w.route?'확보한 통로는 열려 있어요.':threatActive()?'현장 쪽은 제가 보고 있을게요.':'이쪽은 이제 조용해요.'
  speak('잠깐 생각해도 괜찮아요. '+detail,0)
 }else if(w.clarifying%3===0){
  speak('여기 그대로 있을게요. 하려던 일이 바뀌면 그때 알려줘요.',0)
 }else{
  speak(/[?？]/.test(raw)?'어느 쪽을 보고 물으셨어요? 제가 같이 살펴볼게요.':'제가 뜻을 잘 짚었는지 모르겠어요. 지금 하려던 일이나 보고 있는 걸 짧게 말해 줄래요?',0)
 }
 return end()
}
