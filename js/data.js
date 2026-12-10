// 갓생 하우스 기본 데이터: 퀘스트, 상점, 옷, 방 배치
// 숫자를 바꾸고 싶으면 이 파일만 고치면 된다.

export const XP_PER_LV = 1500;
export const DIFF = {
  easy: { label: '쉬움', xp: 5, coin: 2 },
  normal: { label: '보통', xp: 10, coin: 5 },
  hard: { label: '어려움', xp: 20, coin: 10 },
};

export const ROOMS = [
  { id: 'living', name: '거실', stat: '살림', img: 'assets/room/거실.png', color: '#f6c8b0' },
  { id: 'bed', name: '침실', stat: '체력', img: 'assets/room/침실.png', color: '#f3b6c4' },
  { id: 'work', name: '작업방', stat: '지성', img: 'assets/room/작업방.png', color: '#b9cfae' },
  { id: 'powder', name: '파우더룸', stat: '매력', img: 'assets/room/파우더룸.png', color: '#cdb8e6' },
  { id: 'bath', name: '화장실', stat: null, img: 'assets/room/화장실.png', color: '#b5cff0' },
];
export const STAT_ROOMS = ROOMS.filter(r => r.stat);

// 일일 퀘스트 (night: 다음 날 아침 '어제' 칸에 체크하는 밤 퀘스트)
export const DAILY = [
  { id: 'sleep', act: '잠', place: 'home', short: '폰 끄고 취침', icon: 'moon', name: '12시 전 폰 끄고 자기', room: 'bed', diff: 'normal', night: true },
  { id: 'water', act: '물', place: 'home', short: '물 1L', icon: 'drop', name: '물 1L', room: 'bed', diff: 'easy' },
  { id: 'vitamin', act: '물', place: 'home', short: '영양제', icon: 'pill', name: '영양제 먹기', room: 'bed', diff: 'easy' },
  { id: 'duo', act: '공부', place: 'cafe', short: '듀오', icon: 'owl', name: '듀오링고', room: 'work', diff: 'easy' },
  { id: 'massage', act: '경락', place: 'home', short: '경락', icon: 'spark', name: '얼굴·상체 경락', room: 'powder', diff: 'normal' },
];
export const DAILY_GOAL = 3; // 3개 이상이면 달성한 날

// 수시 퀘스트: 운동
export const EXERCISE = [
  { id: 'short', label: '30분 미만', diff: 'easy' },
  { id: 'mid', label: '30분~1시간', diff: 'normal' },
  { id: 'long', label: '1시간 이상', diff: 'hard' },
];

// 주간·월간 퀘스트 (코인은 XP의 절반)
export const WEEKLY = [{ id: 'clean', name: '대청소', room: 'living', xp: 50, target: 1 }];
export const MONTHLY = [
  { id: 'youtube', name: '유튜브 영상 업로드', room: 'work', xp: 60, target: 2, per: true },
];
export const SAVING = { name: '저축 100만 원', room: 'living', xp: 100, target: 1000000 };

export const MAIN_REWARD = { check: 20, step: 200, quest: 500, attempt: 30, weight: 10 };
export const ONEOFF_REWARD = { xp: 50, coin: 25 };

// 메인 퀘스트. counter: 0/N 세는 항목, attempt: 결과를 정할 수 없는 도전, final: 앞 단계를 다 끝내야 열림
export const MAIN = [
  {
    id: 'job', name: '이직', room: 'work', goal: '3월 말', trophy: 'badge',
    steps: [
      { id: 'pf', name: '포트폴리오 완성', due: '2027-01-31', checks: ['작업 고르기', '작업 1', '작업 2', '작업 3', 'PDF 정리'] },
      { id: 'apply', name: '지원', due: '2027-02-28', checks: ['지원할 회사 10곳 목록', '회사별 이력서 다듬기'], counter: { label: '지원', target: 10, attempt: true } },
      { id: 'interview', name: '면접', due: '2027-03-31', attempt: true },
      { id: 'hired', name: '합격·입사', final: true },
    ],
  },
  {
    id: 'move', name: '이사', room: 'living', goal: '5월 말', trophy: 'key',
    steps: [
      { id: 'cond', name: '조건 정리', checks: ['예산', '지역', '투룸 이상'] },
      { id: 'lh', name: '장기안심 청약', checks: ['공고 확인', '서류 준비'], counter: { label: '신청', target: 1, attempt: true } },
      { id: 'agent', name: '부동산 알아보기', checks: ['시세 조사', '부동산 연락'] },
      { id: 'visit', name: '임장', counter: { label: '집 보러 가기', target: 5 } },
      { id: 'contract', name: '계약·이사', final: true },
    ],
  },
  {
    id: 'jlpt', name: 'JLPT N4', room: 'work', goal: '7월 시험', trophy: 'cert',
    steps: [
      { id: 'book', name: '교재 사기', due: '2027-01-31', checks: ['교재 사기'] },
      { id: 'reg', name: '시험 접수', due: '2027-04-30', checks: ['접수 완료'] },
      { id: 'study', name: '진도', checks: ['단어', '문법', '독해', '청해'] },
      { id: 'mock', name: '모의고사', checks: ['모의고사 1회'] },
      { id: 'exam', name: '응시·합격', due: '2027-07-04', final: true },
    ],
  },
];
export const WEIGHT_GOAL = 52;

export const ONEOFF_DEFAULT = [
  { id: 'o1', name: '이사 전 안 쓰는 물건 정리', room: 'living' },
  { id: 'o2', name: '밤 11시 이후 인스타 시간 제한 설정', room: 'bed' },
];

// 아바타 그림: 64x122칸, 발은 아래에서 2칸 위. 옷마다 얼굴 위치가 조금씩 달라 액세서리를 이만큼 옮긴다
export const AV = { w: 128, h: 244, k: 2, scale: 0.48 }; // 그림은 원본 한 칸=2x2, 좌표(at·AV_OFF)는 칸 단위
export const AV_OFF = {"00_기본": [0, 0], "01_면접룩": [0, 2], "02_출근룩": [0, 2], "03_운동복": [0, 2], "05_외출룩": [0, 0], "06_피크닉룩": [0, 0], "07_운동복2": [0, 1], "08_원피스": [0, 2], "09_여름룩": [0, 4], "10_가을트렌치": [0, 4], "11_겨울룩": [0, 1], "12_연말파티룩": [0, 4], "13_샤워룩": [0, 2], "14_단발가디건": [0, 2], "15_포니테일": [0, -1], "16_똥머리셔츠": [0, -4], "17_반묶음원피스": [0, -3], "18_양갈래멜빵": [0, -2], "19_겨울코트2": [0, 2], "26_롱패딩": [0, 0], "27_숏패딩": [0, 0], "28_니트원피스": [0, 0], "29_떡볶이코트": [0, -2], "30_플리스": [0, 0], "31_크리스마스": [0, -2], "20_잠옷핑크": [0, 0], "21_잠옷체크": [0, 0], "22_곰돌이잠옷": [0, -3], "23_새틴잠옷": [0, 2], "24_수면안대잠옷": [0, 0], "25_잠옷원피스": [0, -1]};

// 옷 (처음부터 모두 옷장에 있음)
export const OUTFITS = [
  ['00_기본', '기본'], ['01_면접룩', '면접룩'], ['02_출근룩', '출근룩'], ['03_운동복', '운동복'],
  ['05_외출룩', '외출룩'], ['06_피크닉룩', '피크닉룩'], ['07_운동복2', '운동복 2'], ['08_원피스', '원피스'],
  ['09_여름룩', '여름룩'], ['10_가을트렌치', '가을 트렌치'], ['11_겨울룩', '겨울룩'], ['12_연말파티룩', '연말 파티룩'],
  ['14_단발가디건', '단발 가디건'], ['15_포니테일', '포니테일 트랙'], ['16_똥머리셔츠', '똥머리 셔츠'], ['17_반묶음원피스', '반묶음 원피스'],
  ['18_양갈래멜빵', '양갈래 멜빵'], ['19_겨울코트2', '겨울 코트'],
  ['26_롱패딩', '롱패딩'], ['27_숏패딩', '숏패딩'], ['28_니트원피스', '니트 원피스'], ['29_떡볶이코트', '떡볶이 코트'], ['30_플리스', '뽀글이 플리스'], ['31_크리스마스', '크리스마스 니트'],
  ['20_잠옷핑크', '핑크 잠옷', 1], ['21_잠옷체크', '체크 잠옷', 1], ['22_곰돌이잠옷', '곰돌이 잠옷', 1],
  ['23_새틴잠옷', '새틴 잠옷', 1], ['24_수면안대잠옷', '수면안대 잠옷', 1], ['25_잠옷원피스', '잠옷 원피스', 1],
].map(([file, name, pj]) => ({ id: file, name, pj: !!pj, img: `assets/avatar/${file}.png`, off: AV_OFF[file] || [0, 0] }));
export const SHOWER_OUTFIT = 'assets/avatar/13_샤워룩.png';

// 상점. kind: acc(액세서리, slot), pet, furn(가구, room). replaces: 바꿔 끼우는 기본 가구
export const SHOP = [
  { id: 'pin', img: 'assets/acc/리본핀.png', at: [40, 26], kind: 'acc', slot: 'head', name: '리본 핀', lv: 1, price: 100, emoji: '🎀' },
  { id: 'glasses', img: 'assets/acc/안경.png', at: [17, 48], kind: 'acc', slot: 'face', name: '동그란 안경', lv: 1, price: 150, emoji: '👓' },
  { id: 'mug', img: 'assets/acc/머그.png', at: [48, 79], kind: 'acc', slot: 'hand', name: '커피 머그', lv: 1, price: 100, emoji: '☕' },
  { id: 'vocab', img: 'assets/acc/단어장.png', at: [48, 75], kind: 'acc', slot: 'hand', name: '일본어 단어장', lv: 3, price: 300, emoji: '📕', goal: 'JLPT' },
  { id: 'headphone', img: 'assets/acc/헤드폰.png', at: [7, 16], kind: 'acc', slot: 'head', name: '헤드폰', lv: 3, price: 400, emoji: '🎧', goal: '유튜브' },
  { id: 'ecobag', img: 'assets/acc/에코백.png', at: [3, 71], kind: 'acc', slot: 'bag', name: '캔버스 에코백', lv: 3, price: 500, emoji: '👜' },
  { id: 'tote', img: 'assets/acc/토트백.png', at: [2, 69], kind: 'acc', slot: 'bag', name: '가죽 토트백', lv: 6, price: 1200, emoji: '💼', goal: '새 회사' },
  { id: 'pearl', img: 'assets/acc/진주귀걸이.png', at: [12, 56], kind: 'acc', slot: 'face', name: '진주 귀걸이', lv: 9, price: 2000, emoji: '🦪' },

  // 헤어 소품 (slot hair: 하나만 착용). img는 시트E를 자른 뒤 채운다
  { id: 'claw', kind: 'acc', slot: 'hair', name: '집게핀', lv: 1, price: 120, emoji: '🦀' },
  { id: 'bigbow', kind: 'acc', slot: 'hair', name: '큰 리본', lv: 1, price: 150, emoji: '🎀' },
  { id: 'headband', kind: 'acc', slot: 'hair', name: '진주 머리띠', lv: 3, price: 350, emoji: '👑' },
  { id: 'beanie', kind: 'acc', slot: 'hair', name: '니트 비니', lv: 3, price: 400, emoji: '🧶' },
  { id: 'cap', kind: 'acc', slot: 'hair', name: '볼캡', lv: 3, price: 400, emoji: '🧢' },
  { id: 'beret', kind: 'acc', slot: 'hair', name: '베레모', lv: 6, price: 900, emoji: '🎨' },
  { id: 'strawhat', kind: 'acc', slot: 'hair', name: '밀짚모자', lv: 6, price: 1000, emoji: '👒' },
  { id: 'flower', kind: 'acc', slot: 'hair', name: '꽃 화관', lv: 9, price: 1800, emoji: '🌸' },

  { id: 'candle', kind: 'furn', room: 'living', name: '향초', lv: 3, price: 300, emoji: '🕯️' },
  { id: 'monstera', kind: 'furn', room: 'living', name: '몬스테라 화분', lv: 6, price: 800, emoji: '🪴' },
  { id: 'fsofa', kind: 'furn', room: 'living', name: '패브릭 소파', lv: 9, price: 2500, emoji: '🛋️', replaces: 'sofa' },
  { id: 'moodlamp', kind: 'furn', room: 'bed', name: '무드등', lv: 3, price: 400, emoji: '🍄' },
  { id: 'yogamat', kind: 'furn', room: 'bed', name: '요가 매트', lv: 6, price: 1000, emoji: '🧘', goal: '52kg' },
  { id: 'hotelbed', kind: 'furn', room: 'bed', name: '호텔 침구', lv: 9, price: 2500, emoji: '🛏️', replaces: 'bed' },
  { id: 'desklamp', kind: 'furn', room: 'work', name: '책상 스탠드', lv: 3, price: 400, emoji: '💡' },
  { id: 'monitor', kind: 'furn', room: 'work', name: '큰 모니터', lv: 6, price: 1200, emoji: '🖥️', goal: '포트폴리오' },
  { id: 'dchair', kind: 'furn', room: 'work', name: '디자이너 의자', lv: 9, price: 3000, emoji: '🪑', replaces: 'chair' },
  { id: 'cleansing', kind: 'furn', room: 'powder', name: '클렌징 오일', lv: 3, price: 300, emoji: '🧴' },
  { id: 'serum', kind: 'furn', room: 'powder', name: '세럼 세트', lv: 6, price: 900, emoji: '💧' },
  { id: 'pvanity', kind: 'furn', room: 'powder', name: '화장대 세트', lv: 9, price: 2500, emoji: '🪞', replaces: 'vanity' },

  { id: 'pet2', kind: 'pet', name: '두 번째 펫', lv: 4, price: 2000, emoji: '🐾' },
  { id: 'pet3', kind: 'pet', name: '세 번째 펫', lv: 8, price: 2000, emoji: '🐾' },
];
export const PETS = [
  { id: 'cat', img: 'assets/pet/고양이_정면.png', walk: 'assets/pet/고양이_걷기.png', name: '치즈 고양이', emoji: '🐱' },
  { id: 'dog', img: 'assets/pet/강아지_정면.png', walk: 'assets/pet/강아지_걷기.png', name: '흰 말티즈', emoji: '🐶' },
  { id: 'bird', img: 'assets/pet/문조_정면.png', walk: 'assets/pet/문조_걷기.png', name: '문조', emoji: '🐦' },
  { id: 'monkey', img: 'assets/pet/원숭이_정면.png', walk: 'assets/pet/원숭이_걷기.png', name: '아기 원숭이', emoji: '🐵' },
  { id: 'hamster', img: 'assets/pet/햄스터_정면.png', walk: 'assets/pet/햄스터_걷기.png', name: '햄스터', emoji: '🐹' },
];

// 방 배치 (방 이미지 228x228 기준 좌표, y는 바닥에 닿는 아래쪽)
export const FLOOR = { top: 174, bottom: 222, left: 16, right: 212 };
export const FURNITURE = {
  // foot: 아바타가 들어가지 못하는 바닥 깊이(가구 아래쪽 y에서 위로)
  living: [
    { id: 'rug', img: 'assets/furniture/거실_러그.png', x: 130, y: 222, w: 94, flat: true },
    { id: 'sofa', img: 'assets/furniture/거실_소파.png', x: 64, y: 162, w: 88, foot: 19 },
    { id: 'table', img: 'assets/furniture/거실_테이블.png', x: 130, y: 204, w: 48, foot: 14 },
    { id: 'candle', img: 'assets/furniture/상점_향초.png', x: 116, y: 173, w: 14, on: 'table' },
    { id: 'monstera', img: 'assets/furniture/상점_몬스테라.png', x: 198, y: 168, w: 46, foot: 12 },
  ],
  bed: [
    { id: 'bed', img: 'assets/furniture/침실_침대.png', x: 64, y: 190, w: 94, foot: 42 },
    { id: 'nightstand', img: 'assets/furniture/침실_협탁.png', x: 142, y: 160, w: 34, foot: 12 },
    { id: 'moodlamp', img: 'assets/furniture/상점_무드등.png', x: 202, y: 166, w: 24, foot: 8 },
    { id: 'yogamat', img: 'assets/furniture/상점_요가매트.png', x: 180, y: 222, w: 61, flat: true },
  ],
  work: [
    { id: 'desk', img: 'assets/furniture/작업방_책상.png', x: 116, y: 202, w: 82, foot: 15 },
    { id: 'desklamp', img: 'assets/furniture/상점_스탠드.png', x: 85, y: 160, w: 21, on: 'desk' },
    { id: 'monitor', img: 'assets/furniture/상점_모니터.png', x: 108, y: 160, w: 42, on: 'desk' },
    { id: 'chair', img: 'assets/furniture/작업방_의자.png', x: 186, y: 214, w: 37, foot: 12 },
  ],
  powder: [
    { id: 'vanity', img: 'assets/furniture/파우더룸_화장대.png', x: 70, y: 164, w: 60, foot: 17 },
    { id: 'cleansing', img: 'assets/furniture/상점_클렌징오일.png', x: 51, y: 128, w: 12, on: 'vanity' },
    { id: 'serum', img: 'assets/furniture/상점_세럼세트.png', x: 92, y: 128, w: 24, on: 'vanity' },
    { id: 'stool', img: 'assets/furniture/파우더룸_스툴.png', x: 70, y: 196, w: 31, foot: 10, hideIf: 'pvanity' },
  ],
  bath: [
    { id: 'tub', img: 'assets/furniture/욕조열림.png', imgClosed: 'assets/furniture/욕조닫힘.png', x: 58, y: 214, w: 95, act: 'shower' },
    { id: 'booth', img: 'assets/furniture/변기열림.png', imgClosed: 'assets/furniture/변기닫힘.png', x: 176, y: 208, w: 76, act: 'toilet' },
  ],
};
// 상점에서 사야 보이는 가구
export const SHOP_FURN_IDS = new Set(SHOP.filter(s => s.kind === 'furn' && !s.replaces).map(s => s.id));

// 펫이 말하는 JLPT N4 단어 (하루에 하나)
export const WORDS = [
  ['会議', 'かいぎ', '회의'], ['経験', 'けいけん', '경험'], ['準備', 'じゅんび', '준비'], ['説明', 'せつめい', '설명'],
  ['予定', 'よてい', '예정'], ['趣味', 'しゅみ', '취미'], ['引っ越し', 'ひっこし', '이사'], ['運動', 'うんどう', '운동'],
  ['習慣', 'しゅうかん', '습관'], ['必要', 'ひつよう', '필요'], ['大切', 'たいせつ', '소중함'], ['特別', 'とくべつ', '특별'],
  ['研究', 'けんきゅう', '연구'], ['留学', 'りゅうがく', '유학'], ['試験', 'しけん', '시험'], ['合格', 'ごうかく', '합격'],
  ['練習', 'れんしゅう', '연습'], ['連絡', 'れんらく', '연락'], ['相談', 'そうだん', '상담'], ['約束', 'やくそく', '약속'],
  ['旅行', 'りょこう', '여행'], ['景色', 'けしき', '경치'], ['季節', 'きせつ', '계절'], ['天気', 'てんき', '날씨'],
  ['気分', 'きぶん', '기분'], ['心配', 'しんぱい', '걱정'], ['安心', 'あんしん', '안심'], ['残念', 'ざんねん', '유감'],
  ['確か', 'たしか', '확실함'], ['丁寧', 'ていねい', '정중함'], ['熱心', 'ねっしん', '열심'], ['複雑', 'ふくざつ', '복잡'],
  ['続ける', 'つづける', '계속하다'], ['集める', 'あつめる', '모으다'], ['決める', 'きめる', '정하다'], ['届ける', 'とどける', '전하다'],
  ['調べる', 'しらべる', '조사하다'], ['比べる', 'くらべる', '비교하다'], ['頑張る', 'がんばる', '힘내다'], ['手伝う', 'てつだう', '돕다'],
  ['間に合う', 'まにあう', '시간에 맞추다'], ['片付ける', 'かたづける', '정리하다'], ['育てる', 'そだてる', '기르다'], ['選ぶ', 'えらぶ', '고르다'],
  ['払う', 'はらう', '지불하다'], ['貯金', 'ちょきん', '저금'], ['給料', 'きゅうりょう', '월급'], ['会社', 'かいしゃ', '회사'],
  ['面接', 'めんせつ', '면접'], ['社員', 'しゃいん', '사원'], ['部長', 'ぶちょう', '부장'], ['仕事', 'しごと', '일'],
  ['computer', 'コンピューター', '컴퓨터'], ['写真', 'しゃしん', '사진'], ['美術', 'びじゅつ', '미술'], ['文化', 'ぶんか', '문화'],
  ['意見', 'いけん', '의견'], ['理由', 'りゆう', '이유'], ['自由', 'じゆう', '자유'], ['将来', 'しょうらい', '장래'],
].filter(w => w[0] !== 'computer');

// 오늘의 핵심: 매일 아침 이 중 하나를 골라 홈 맨 위에 크게 보여 준다.
// kind 'timer' = 25분 집중으로 채움, 'ex' = 운동 기록으로 채움. due가 없으면 이달 말이 마감.
export const FOCUS = [
  { id: 'pf', place: 'cafe', name: '포트폴리오', verb: '포트폴리오 작업', room: 'work', kind: 'timer', quest: 'job', icon: 'quest' },
  { id: 'jp', place: 'cafe', name: 'JLPT 공부', verb: '일본어 공부', room: 'work', kind: 'timer', due: '2027-07-04', icon: 'star' },
  { id: 'ex', place: 'park', name: '운동', verb: '운동', room: 'bed', kind: 'ex', icon: 'run' },
  { id: 'yt', place: 'cafe', name: '유튜브', verb: '영상 작업', room: 'work', kind: 'timer', monthly: true, icon: 'video' },
];
export const FOCUS_MIN = 25;
export const FOCUS_XP = 30;
// 캐릭터를 누르면 하는 뜬금없는 한마디 (상황 대사보다 자주 나온다)
export const SILLY = [
  '방금 구름이 붕어빵처럼 생겼어', '나 사실 어제 꿈에서 펭귄이었어', '양말 한 짝은 어디로 가는 걸까', '오늘 운세: 떡볶이 먹으면 대박',
  '내 머리카락 몇 가닥인지 세다가 포기함', '비둘기랑 눈 마주쳤어. 내가 졌어', '붕어빵은 팥이지. 반박 안 받아', '배고픈 거 아니고 심심한 거야',
  '고양이 되면 하루 종일 잘 거야', '지금 이 순간 귀여움 +1', '마카롱 이름 지어 줬어. 마카롱이야', '구름 위에서 낮잠 자고 싶다',
  '오늘 내 별명은 갓생요정이야', '찰떡아이스 반 나눠 줄까?', '냉장고에 뭐 있는지 갑자기 궁금해', '하품 전염됐지? 그치?',
  '나 방금 혼자 웃었어. 이유는 비밀', '우주에도 편의점 있을까', '감자는 무슨 요리든 최고야', '내일의 나한테 미뤄도 되나…',
  '양 한 마리, 양 두 마리… 아 낮이구나', '똑똑, 누구세요? …갓생입니다', '푸딩처럼 말랑해지고 싶은 날', '귤 까는 소리 좋아',
  '오늘은 왠지 행운의 날 같아', '지금 내 HP 87%', '산타한테 편지 써야 하나', '어묵 국물 한 입만…',
  '나도 레벨업하면 날개 생겨?', '방금 생각났는데, 까먹었어', '쿠키 먹은 거 아니야. 쿠키가 사라진 거야', '눈사람 만들면 이름 뭐로 할까',
  '귀엽다고 해 주면 열심히 할게', '두더지처럼 이불 속에 숨고 싶다', '너 오늘 좀 멋있다?', '토끼는 왜 귀가 길까. 귀여우려고!',
];
export const CHEER = ['잘했어!', '최고야', 'えらい!', '오늘도 한 칸', '멋져요', 'すごい!'];

// 홈 상태 화면: 오늘 하트 (방 = 스탯). goal 점수를 채우면 하트 5개
// 일주일 목표 점수: 체력 하루 4점×5일, 지성 듀오 매일+집중 몇 번, 매력 경락 3번+옷 4일, 살림 대청소 한 번(저축은 한 달에 한 번이라 그 주의 보너스)
export const HEART_GOAL = { bed: 20, work: 14, powder: 10, living: 2 };
// 시간대별 기본 방 (행동을 누르면 20분 동안 그 방으로)
// 장소: 배경 그림 한 장. floorTop = 아바타가 설 수 있는 가장 안쪽 줄(228 좌표)
export const PLACES = [
  { id: 'home', name: '내 방', img: 'assets/place/내방_아침.webp', night: 'assets/place/내방_밤.webp', floorTop: 168, mess: true },
  { id: 'cafe', name: '카페', img: 'assets/place/카페.webp', floorTop: 172 },
  { id: 'city', name: '거리', img: 'assets/place/도시.webp', floorTop: 160, seasons: { spring: 'assets/place/거리_봄.webp', summer: 'assets/place/도시.webp', autumn: 'assets/place/거리_가을.webp', winter: 'assets/place/거리_겨울.webp' } },
  { id: 'park', name: '공원', img: 'assets/place/공원.webp', floorTop: 166, seasons: { spring: 'assets/place/공원.webp', summer: 'assets/place/공원_여름.webp', autumn: 'assets/place/공원_가을.webp', winter: 'assets/place/공원_겨울.webp' } },
  { id: 'fame', name: '명예의 전당', img: 'assets/place/명예의전당.webp', floorTop: 172 },
];
// 장소마다 입는 옷 (옷장에서 장소별로 바꿀 수 있음). night = 밤의 내 방
export const PLACE_OUTFIT = { home: '00_기본', night: '20_잠옷핑크', cafe: '05_외출룩', city: '02_출근룩', park: '03_운동복', fame: '00_기본' };
export const OUTFIT_SLOTS = [['home', '내 방'], ['night', '밤'], ['cafe', '카페'], ['city', '거리'], ['park', '공원'], ['fame', '명예의 전당']];
// 명예의 전당 선반 12칸 (그림 기준 %: 가운데 x, 선반 바닥 y). 왼쪽 위부터 오른쪽으로
export const FAME_COLS = [29.6, 44.4, 58.7, 73.6], FAME_ROWS = [30.2, 41.2, 51.5];
// 계절: 3~5월 봄, 6~8월 여름, 9~11월 가을, 12~2월 겨울
export const season = (m = new Date().getMonth() + 1) => m >= 3 && m <= 5 ? 'spring' : m <= 8 && m >= 6 ? 'summer' : m >= 9 && m <= 11 ? 'autumn' : 'winter';
// 크리스마스 트리: 12/1~12/25에만 나온다. x·y는 방 좌표(228칸)에서 트리 밑동 가운데, w는 너비
export const XMAS_TREE = { at: { home: { x: 198, y: 194, w: 64 }, city: { x: 36, y: 206, w: 66 }, park: { x: 192, y: 208, w: 72 }, cafe: { x: 32, y: 202, w: 62 } } };
export const isXmas = (d = new Date()) => d.getMonth() === 11 && d.getDate() <= 25;
export const isDark = h => h >= 18 || h < 5;
export const ROOM_BY_HOUR = h => (h < 9 || h >= 21) ? 'home' : h < 12 ? 'city' : h < 14 ? 'cafe' : h < 18 ? 'city' : 'park';

// 공휴일 (대체공휴일 포함). 해마다 새로 넣어야 한다. 음력 휴일·선거일은 정부 발표 기준.
export const HOLIDAYS = {
  '2026-01-01': '신정', '2026-02-16': '설날', '2026-02-17': '설날', '2026-02-18': '설날', '2026-03-01': '삼일절', '2026-03-02': '대체휴일',
  '2026-05-05': '어린이날', '2026-05-24': '부처님오신날', '2026-05-25': '대체휴일', '2026-06-03': '지방선거', '2026-06-06': '현충일',
  '2026-08-15': '광복절', '2026-08-17': '대체휴일', '2026-09-24': '추석', '2026-09-25': '추석', '2026-09-26': '추석', '2026-09-28': '대체휴일',
  '2026-10-03': '개천절', '2026-10-05': '대체휴일', '2026-10-09': '한글날', '2026-12-25': '크리스마스',
  '2027-01-01': '신정', '2027-02-06': '설날', '2027-02-07': '설날', '2027-02-08': '설날', '2027-02-09': '대체휴일', '2027-03-01': '삼일절',
  '2027-05-05': '어린이날', '2027-05-13': '부처님오신날', '2027-06-06': '현충일', '2027-08-15': '광복절', '2027-08-16': '대체휴일',
  '2027-09-14': '추석', '2027-09-15': '추석', '2027-09-16': '추석', '2027-10-03': '개천절', '2027-10-04': '대체휴일',
  '2027-10-09': '한글날', '2027-10-11': '대체휴일', '2027-12-25': '크리스마스', '2027-12-27': '대체휴일',
};
