const rescueSignals = [
 {
  appears:'열린 틈 너머, 승강장 끝의 쓰러진 광고판 밑에서 손전등이 짧게 두 번 깜빡인다.',
  identify:'승강장 끝에 갇힌 승객이에요. 광고판 밑에서 손전등을 들고 있어요. 선로 쪽이 어두우니 벽을 따라가면 돼요.',
  answer:'봤어요! 저 여기 있어요. 발목을 다쳐 못 일어나겠어요. 손전등은 계속 켜 둘게요.',
  after:'구조된 승객이 손전등을 끈다. “전기가 나가기 직전에 역무실 문 앞에서 협회 출입증을 단 사람을 봤어요.”',
  testimony:'얼굴은 못 봤어요. 파란 목줄에 달린 협회 출입증이었어요. 카드를 찍고 들어갔으니 역무실 출입 기록에 남았을 거예요.'
 },
 {
  appears:'길이 열리자 선착장 안쪽에서 구명조끼의 반사띠가 보인다. 누군가 난간을 두 번 두드린다.',
  identify:'선착장 안쪽의 안내원이 보내는 신호예요. 바닥이 물에 잠겼으니 난간 쪽으로 접근해요.',
  speaker:'안내원',
  answer:'여기예요! 난간 옆에 있어요. 밧줄 한쪽은 제가 잡고 있을게요.'
 },
 {
  appears:'통로가 열리는 순간 지하 방화문 아래로 조그만 빛이 비친다. 누군가 손전등을 좌우로 흔든다.',
  identify:'지하 방화문 뒤에 기록 담당자가 있어요. 반사된 빛은 복도에 흩어지지만 저 문 밑에서 오는 불빛은 움직임이 일정해요.',
  speaker:'기록 담당자',
  answer:'여기 있어요! 방화문 아래에 파란 파일을 끼워 둘게요. 그게 제 위치예요.'
 },
 {
  appears:'열린 통로로 차고지 안쪽이 보인다. 막차에서 비상등이 두 번 깜빡인다.',
  identify:'막차에 갇힌 기사가 비상등으로 위치를 알렸어요. 운전석 옆 창문으로 말을 걸 수 있어요.',
  speaker:'기사',
  answer:'기사입니다. 비상등이 보이면 운전석 쪽 창으로 와 주세요. 문은 안에서 걸렸어요.'
 }
]

function rescueSignalAction(text){
 if(!/신호|불빛|손전등|(?:두번|2번)(?:깜빡|두드)|비상등/.test(text))return ''
 if(/하지마|하지말|안할래|아니라|무시|나중에|건드리지|보내지말|답하지/.test(text))return ''
 if(/어떻게|어디|누구|누가|왜|무슨|보내도|답해도|답을해도|깜빡여도|보낼까|답할까|보낼수|답할수|보내면|데려가도/.test(text))return 'look'
 if(/구해|구할게|구조|데리러|데려|데리고|모셔|부축|업고/.test(text))return 'save'
 if(/돌려보내|답해|답장|답할|답을보내|응답|깜빡여|깜빡일|두드려|두드릴|신호를보내|신호보내|알려줄게/.test(text))return 'answer'
 if(/뭐|뭔|확인|살펴|보여|들려|찾아/.test(text))return 'look'
 return ''
}

function rescueSignalReply(signal,stage,action){
 if(stage==='rescued')return {who:0,line:'그 신호를 보낸 분은 이미 안전선 밖에 있어요.'}
 if(action==='answer')return {who:signal.speaker||'승객',line:signal.answer}
 return {who:0,line:signal.identify}
}

function rescueWitnessQuestion(text){
 return /출입증|파란목줄/.test(text)&&/누구|누가|봤|생겼|무슨|어땠|기억|알려|말해/.test(text)&&!/기록을?조사|기록을?확인할|하지마|못봤으면/.test(text)
}

if(typeof module!=='undefined')module.exports={rescueSignals,rescueSignalAction,rescueSignalReply,rescueWitnessQuestion}
