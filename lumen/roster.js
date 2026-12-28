// Stable indices are shared by the saved free-play story and the AI cast.
const rescueRoster=[
 {name:'세리아',age:28,role:'빙결의 여왕',aliases:['빙결의여왕','빙결','여왕','얼음'],ability:'얼음벽과 발판을 만들어 엄호한다.',manner:'차분한 존댓말',voiceKey:7,
  arrival:'세리아예요. 발밑에 얼음이 생겨도 놀라지 마세요. 제가 지나갈 길을 남겨 둘게요.'},
 {name:'연화',age:26,role:'검성',aliases:['검성'],ability:'막힌 문을 열고 마수의 시선을 끈다.',manner:'활기찬 반말',voiceKey:'blade',
  arrival:'연화야. 검이라면 내가 맡을게. 어디가 막혔는지만 알려 줘.'},
 {name:'베라',age:30,role:'공간의 마녀',aliases:['공간의마녀','공간','마녀','거울'],ability:'안전선과 구조 현장을 지름길로 잇는다.',manner:'느긋한 반말',voiceKey:'witch',
  arrival:'베라야. 연결할 장소를 알려 주면 그곳에 문을 낼 수 있어.'},
 {name:'리엘',age:26,role:'치유의 성녀',aliases:['치유의성녀','치유사','성녀','의무관'],ability:'현장에서 지혈과 통증 완화를 돕고, 부상자를 먼저 분류한다.',manner:'안심시키는 존댓말',
  arrival:'리엘입니다. 손을 댈 땐 먼저 말씀드릴게요. 걸을 수 없는 분부터 저한테 데려와 주세요.',
  voice:{hello:'리엘이에요. 똑바로 서 있으려고 애쓰지 않아도 괜찮아요. 지금 어디 불편하세요?',want:'조용한 동네에서 해 질 때까지만 문을 여는 진료소를 갖고 싶어요.',why:'늦게 와도 기다려 주는 곳이 필요할 때가 있거든요.',care:'제 손 위에 손을 올려 보세요. 숨을 급하게 모으지 않아도 돼요.',fear:'무서워도 돼요. 먼저 제가 여기 같이 있을게요.',thanks:'고마움은 제가 받을게요. 그 대신 오늘은 꼭 밥 챙기세요.',love:'그런 얘기는 당신 맥이 좀 진정된 뒤에 하려 했는데… 사실 제 쪽도 빨라졌어요.',hand:'손이 좀 차죠? 치유할 때는 이렇게 온기가 서로 옮겨가요.',food:'따뜻한 단호박 수프',secret:'한가할 때마다 약초 화분에 이름을 지어 줘요. 저만 아는 이름이에요.'}},
 {name:'카린',age:29,role:'폭풍 궁수',aliases:['폭풍궁수','궁수','궁병'],ability:'먼 곳에서 바람 화살로 적을 밀어내고 아군의 이동을 엄호한다.',manner:'짧고 자신감 있는 반말',
  arrival:'카린이야. 멀리 있는 건 내 몫. 화살이 지나갈 빈 길만 하나 알려 줘.',
  voice:{hello:'카린이야. 오기 전에 바람 방향부터 확인했어. 바깥에서 본 상황도 알려 줄까?',want:'누가 재촉하기 전에 가장 먼 데까지 가 보고 싶어.',why:'멀리 내다보면서도 내 발로 가 본 곳은 적거든.',care:'짐을 이쪽으로 넘겨. 남들 보는 데서 계속 버틸 필요는 없어.',fear:'무서우면 내 등 뒤에 서. 크게 숨을 내쉴 때 내가 먼저 활을 당길게.',thanks:'잘 봤네. 네가 맡은 쪽도 정확했어.',love:'한 번만 더 말해 봐. 멀리 날아가는 화살보다 그 말이 더 신경 쓰여.',hand:'손이 떨리면 손바닥을 펴. 나도 처음 활을 잡을 땐 그랬어.',food:'매운 닭꼬치',secret:'시합 전에 활보다 신발끈을 더 오래 살펴. 첫 대회에서 줄이 풀려 넘어졌거든.'}},
 {name:'유라',age:27,role:'그림자 추적자',aliases:['그림자추적자','추적자','정찰병'],ability:'그림자에 남은 발자국으로 실종자와 숨은 단서를 찾는다.',manner:'관찰을 즐기는 낮은 반말',
  arrival:'유라. 불빛이 없는 쪽은 내가 볼게. 본 것만 말할 테니 안심해.',
  voice:{hello:'왔구나. 들어올 때 보니 네 발걸음은 기억하기 쉽더라.',want:'누군가 날 찾으러 와 주는 게 어떤 기분인지 알아보고 싶어.',why:'늘 내가 남들 발자국을 따라갔거든. 반대 방향도 한 번은 궁금하지.',care:'말이 안 나오면 가만히 있어도 돼. 네가 일어나면 그때 같이 나가자.',fear:'내가 먼저 어두운 데 들어갈게. 넌 불빛이 닿는 자리를 지켜 줘.',thanks:'네가 알아봐 줘서 좋다. 내가 애쓴 건 대개 눈에 안 띄거든.',love:'앞서 가지 말라고 해 줄래? 너랑 발을 맞춰 걷고 싶어.',hand:'조금 더 대고 있어도 돼? 사람 손 온도를 오래 느껴 본 적이 별로 없어.',food:'설탕 없이 끓인 코코아',secret:'잠이 안 오면 밤새 지하철 행선지를 외워. 어두운 데서도 집 찾을 수 있게.'}},
 {name:'노엘',age:31,role:'강철 수호자',aliases:['강철수호자','수호자','탱커','방패기사'],ability:'큰 방패와 받침대로 대피로가 무너지지 않게 지탱한다.',manner:'원칙을 중시하는 단정한 존댓말',
  arrival:'강철 수호자 노엘입니다. 버텨 줄 벽이나 떠받칠 곳을 가리켜 주십시오. 길이 열리면 끝까지 받치겠습니다.',
  voice:{hello:'노엘입니다. 당신이 지나갈 길에 위험한 곳이 없는지 살폈습니다.',want:'언젠가 교대를 한 번도 알리지 않는 휴가를 보내고 싶습니다.',why:'하루는 제가 아닌 다른 사람이 지켜 주면 어떨지 궁금하군요.',care:'잠깐 기대셔도 됩니다. 장비는 제가 들어 드리죠.',fear:'제 방패가 앞에 있습니다. 발밑만 천천히 살피십시오.',thanks:'함께 버텼으니 서로에게 할 말이군요. 감사합니다.',love:'기다려 달라는 부탁이라면, 당신한테는 아주 오래 기다릴 수 있습니다.',hand:'장갑을 벗겠습니다. 그래야 제가 여기 있는 걸 알 수 있을 테니까요.',food:'소금 버터를 바른 갓 구운 빵',secret:'방어술 연습에 쓰는 돌마다 별명을 붙였습니다. 제일 큰 돌이 제 부사수입니다.'}}
]

function compactSummonText(text){
 return text.normalize('NFC').toLowerCase().replace(/[^가-힣ㄱ-ㅎㅏ-ㅣa-z0-9]/g,'')
}
function namedSummons(text){
 const compact=compactSummonText(text)
 const direct=rescueRoster.map((person,index)=>compact.includes(person.name)?index:-1).filter(index=>index>=0)
 if(direct.length)return direct
 return rescueRoster.map((person,index)=>person.aliases.some(alias=>compact.includes(alias))?index:-1).filter(index=>index>=0)
}
function requestedSummons(text){
 const compact=compactSummonText(text)
 if(/(?:소환|부르|불러).{0,7}(하지마|말고|안하|않|했니|했어|가능|수있|수없|할까)|소환.*(?:방법|목록|리스트|명단|있어|몇명|가능)|안(?:불러|부르|소환)|(?:불러도|소환해도)(?:돼|되)|왜.*소환/.test(compact))return []
 const invitedForTask=rescueRoster.map((person,index)=>
  compact.includes(person.name+'을불러')||compact.includes(person.name+'를불러')?index:-1
 ).filter(index=>index>=0)
 if(invitedForTask.length)return invitedForTask
 if(!/소환(?:해|하|한|할|시|$)|불러(?:줘|주세?요|주시|줄래|와|온|오|낸|$)|부른다|부를게|나와(?:줘|주세요|$)|와줄래|와줘|(?:같이|함께)와/.test(compact))return []
 return namedSummons(text)
}

const rescueNpcRoles=['역무원','구조대원','승객','연구원','안내원','정비사','경비원','기록 담당자','협회 조사관','카페 직원','낯선 인물']

if(typeof module!=='undefined')module.exports={rescueRoster,namedSummons,requestedSummons,rescueNpcRoles}
