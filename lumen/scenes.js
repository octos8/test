// Scenes are derived from saved choices so replay and resume show the same frames.
const sceneSheets = {
 reinforcements:{cols:2,rows:2,labels:['치유의 성녀 리엘','폭풍 궁수 카린','그림자 추적자 유라','강철 수호자 노엘']},
 objects:{cols:4,rows:3,labels:['고래 회중시계','사진관의 암실','유리병 속 꽃잎','유리문의 지문','별표가 그려진 테이프','별빛 물뿌리개','검은 깃털','역무실 열쇠','배달 가방의 게이트','비상 방송 마이크','만두 한 그릇','황금 가면']},
 places:{cols:4,rows:3,labels:['고래가 떠오른 종착역','벚꽃 아래 사진관','장미 정원','네온빛 거리','옥상의 방송국','보름달 아래 정원','다시 열린 산문','폐역의 막차','불 켜진 김밥집','시계탑의 저녁','단풍 아래 객잔','북부의 겨울 궁전']},
 fantasy: {cols:4,rows:4,labels:[
  '푸른 게이트 앞의 강해리','마지막 회차의 한이준','객잔의 천마 백무영','눈 내리는 성 앞의 카일 로엔',
  '던전에 도착한 배달 가방','금이 간 회중시계','검게 변한 은젓가락','보라색 보석이 박힌 약혼반지',
  '던전 바닥에 꽂힌 부러진 검','회차를 기록한 수첩','용을 새긴 마교의 옥새','붉은 밀랍으로 봉한 계약서',
  '푸른 전격으로 출구를 여는 강해리','아침 햇살 아래 손을 내미는 한이준','만두를 집어 든 백무영','첫 춤을 청하는 카일 로엔'
 ]},
 classics: {cols:4,rows:4,labels:[
  '돋보기를 든 홈즈','볼이 붉어진 다아시','시계를 든 흰토끼','창가의 드라큘라 백작',
  '진흙에 찍힌 발자국','다아시의 편지','한 입 베어 문 딸기 타르트','촛불만 비치는 거울',
  '황야의 호루라기','장갑과 장미','흰토끼의 회중시계','귀퉁이가 사라진 초대장',
  '황야를 뛰는 검은 개','장미를 내미는 다아시','나팔을 부는 흰토끼','성으로 날아가는 백작'
 ]},
 cast: {cols:3, rows:3, offset:3, labels:[
  '소환진에서 나타난 세리아','장난스레 윙크하는 연화','미소 짓는 베라',
  '빗자루를 들고 화내는 세리아','검을 뽑아 든 연화','공간의 문을 연 베라'
 ]},
 quest: {cols:4, rows:4, labels:[
  '세리아가 선로를 얼린 순간','연화가 거미의 발을 막는 순간','베라의 거울에 비친 거미','마력 한 점에 이끌린 거미',
  '아이스크림을 나눠 주는 세리아','떡볶이를 먹는 연화','옥상 정원으로 초대하는 베라','길드 사무실에 모인 세 사람'
 ]},
 clues: {cols:4, rows:4, labels:[
  '기차 유리창의 고래 그림','승강장에 떨어진 호루라기와 승차권','벚꽃 아래 두 사람의 사진','사진관의 즉석카메라',
  '검은 장미와 계약서','황제의 인장','겹치는 두 얼굴의 홀로그램','기억을 담은 칩',
  '해 질 무렵의 라디오 부스','책상 위에 놓인 편지','호수에 비친 달','손끝에 내려앉은 나비',
  '무덤 앞에 놓인 청운검','대숲에 드리운 사형의 그림자','폐역에서 깨어난 거미','빛이 스며드는 폐역'
 ]}
}

function chatScene(story,turn,choice,speaker){
 const s=stories[story]
 if(s.unlock){
  const sheet=s.webnovel?'fantasy':'classics'
  if(turn===0)return [sheet,s.column]
  if(turn===1)return [sheet,s.column+4*(choice+1)]
  if(turn===4)return [sheet,s.column+12]
  return null
 }
 if(story!==featured){
  if(turn!==1)return null
  return ['clues',story*2+choice]
 }
 switch(turn){
  case 0:return ['cast',0]
  case 1:return choice===0?['cast',3]:['clues',14]
  case 2:return ['cast',speaker+3]
  case 3:return ['cast',choice===0?speaker:speaker+3]
  case 4:return ['quest',choice]
  case 5:return ['quest',2+choice]
  case 6:return ['quest',4+choice]
 }
 return null
}

// Crop just inside each illustration, including on fractional-pixel screens.
function tileStyle(index,cols,rows){
 const pos=(n,total)=>100*(n*1.026+0.013)/(total*1.026-1)
 const x=pos(index%cols,cols),y=pos(Math.floor(index/cols),rows)
 return `background-size:${cols*102.6}% ${rows*102.6}%;background-position:${x}% ${y}%`
}

function sceneMarkup(frame,zoom=false){
 if(!frame)return ''
 const [sheet,index]=frame
 const {cols,rows,offset=0,labels}=sceneSheets[sheet]
 const label=labels[index]
 const tile=`<span role="img" aria-label="${label}" class="still still-${sheet}" style="${tileStyle(index+offset,cols,rows)}"></span>`
 if(zoom)return tile
 return `<button class="illustration" aria-label="${label} 크게 보기" data-sheet="${sheet}" data-index="${index}" onclick="openFrame(this)">${tile}<span class="expand">${svg('expand')}</span></button>`
}

function openFrame(source){
 const frames=[...document.querySelectorAll('.messages .illustration')]
 let cursor=frames.indexOf(source)
 const draw=()=>{
  const {sheet,index}=frames[cursor].dataset
  modal.querySelector('.large-art').innerHTML=sceneMarkup([sheet,Number(index)],true)
  modal.querySelector('output').textContent=`${cursor+1} / ${frames.length}`
 }
 const move=delta=>{cursor=(cursor+delta+frames.length)%frames.length;draw()}
 modal.setAttribute('aria-label','대화 속 장면')
 modal.innerHTML=`<div class="viewer"><button class="round close" aria-label="닫기" onclick="modal.close()">${svg('x')}</button>
 <div class="large-art"></div><div class="slide-controls">
 <button class="round previous" aria-label="이전 장면">${svg('back')}</button>
 <output></output>
 <button class="round next" aria-label="다음 장면">${svg('right')}</button>
 </div></div>`
 modal.querySelector('.slide-controls').hidden=frames.length<2
 modal.querySelector('.previous').onclick=()=>move(-1)
 modal.querySelector('.next').onclick=()=>move(1)
 const large=modal.querySelector('.large-art')
 let startX
 large.ontouchstart=e=>{startX=e.touches.length===1?e.touches[0].clientX:null}
 large.ontouchend=e=>{
  if(startX==null||e.touches.length)return
  const dx=e.changedTouches[0].clientX-startX
  if(Math.abs(dx)>45)move(dx<0?1:-1)
  startX=null
 }
 modal.querySelector('.viewer').onkeydown=e=>{
  if(e.key==='ArrowRight')move(1)
  if(e.key==='ArrowLeft')move(-1)
 }
 draw()
 modal.showModal()
}
