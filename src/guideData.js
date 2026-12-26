// 이야기와 설명서의 글 내용. 숫자는 config.js 에서 가져와서, 수치를 바꾸면 설명서도 같이 바뀌어요.
//  페이지 = { title, blocks: [...] }
//  블록 종류:
//    { t: 'p',   text, size?, color?, bold? }            문단(자동 줄바꿈)
//    { t: 'h',   text }                                  작은 제목
//    { t: 'row', icon: { k, id }, title, text }          그림 + 제목 + 설명
//    { t: 'key', key, text }                             키·동작 칩 + 설명
//    { t: 'ill', id, h }                                 그림(guideUi.js 의 ILLUSTRATIONS)
//    { t: 'gap', h }                                     빈 칸
import { CONFIG } from './config.js';

const C = CONFIG;
const I = C.items.types;
const W = C.weapons;
const S = C.skills;
const rar = C.upgrades.rarities;

// ---------------- 이야기 ----------------
export const STORY = [
  {
    title: '말랑마을 방앗간',
    blocks: [
      { t: 'ill', id: 'family', h: 270 },
      { t: 'p', size: 21, text: '아주 먼 옛날, 말랑마을에는 맛있는 떡을 만드는 방앗간이 있었어요.' },
      { t: 'p', size: 21, text: '찰떡, 쑥떡, 팥떡은 이 방앗간에서 태어난 말랑말랑한 떡 삼형제랍니다. 마을 사람들은 모두 삼형제의 떡을 좋아했어요.' },
    ],
  },
  {
    title: '눅눅한 장마',
    blocks: [
      { t: 'ill', id: 'rain', h: 270 },
      { t: 'p', size: 21, text: '그런데 어느 해, 지루한 장마가 며칠이고 이어졌어요.' },
      { t: 'p', size: 21, text: '눅눅해진 방앗간 구석에서 포자들이 하나둘 눈을 떴어요. 포자, 동글곰팡이, 곰팡이 덩어리…' },
      { t: 'p', size: 21, text: '곰팡이 군단은 방앗간의 떡을 모두 눅눅하게 만들려고 몰려오기 시작했어요!' },
    ],
  },
  {
    title: '왕곰팡이의 등장',
    blocks: [
      { t: 'ill', id: 'boss', h: 270 },
      { t: 'p', size: 21, text: '곰팡이 군단의 우두머리, 왕곰팡이가 왕관을 쓰고 나타났어요.' },
      { t: 'p', size: 21, text: '"방앗간의 떡은 이제 모두 내 것이다!"' },
      { t: 'p', size: 21, text: '왕곰팡이는 졸개를 부르고, 몸을 날려 돌진해 와요. 조심하세요!' },
    ],
  },
  {
    title: '찰떡방위대 출동!',
    blocks: [
      { t: 'ill', id: 'squad', h: 270 },
      { t: 'p', size: 21, text: '떡 삼형제는 힘을 모아 "찰떡방위대"를 만들었어요.' },
      { t: 'p', size: 21, text: '쓰러진 곰팡이에게서 떨어지는 떡고물을 모으면 점점 강해지고, 꽃잎 회오리나 거대 떡 같은 비장의 기술도 깨울 수 있어요.' },
      { t: 'p', size: 21, text: '말랑마을의 마지막 방앗간을 끝까지 지켜 주세요!', color: '#e0705a', bold: true },
    ],
  },
];

// ---------------- 간단 조작법 ----------------
export const QUICK = [
  {
    title: '핵심 5가지',
    blocks: [
      { t: 'row', icon: { k: 'text', id: '1' }, title: '움직이기만 하면 돼요', text: '공격은 자동! 모바일은 화면 아래를 누른 채 끌거나 가고 싶은 곳을 톡. PC는 방향키·WASD.' },
      { t: 'row', icon: { k: 'gem', id: 'mint' }, title: '구슬을 먹으면 레벨업', text: '적을 잡으면 나오는 구슬을 먹어요. 레벨이 오르면 강화 카드 3장 중 1장을 골라요.' },
      { t: 'row', icon: { k: 'text', id: '3' }, title: '스킬은 화면 아래 버튼', text: '레벨 5·10·15·20에 스킬을 얻어요. PC는 1~4 키. 쿨타임이 돌아오면 바로 써요.' },
      { t: 'row', icon: { k: 'text', id: '★' }, title: '보스를 잡으면 클리어', text: '레벨 상한에서 보스가 나와요. 빨리, 적게 맞고 깰수록 별이 늘고 포인트를 더 받아요.' },
      { t: 'row', icon: { k: 'text', id: '5' }, title: '포인트로 떡을 키워요', text: '"떡 장비 강화"에서 스탯·장비를 올려요. 설정에서 소리·진동을 켜고 끄고, 기록 백업도 해요.' },
    ],
  },
];

// ---------------- 상세 사용법 ----------------
const step = C.difficulty.stepSeconds;

export const MANUAL = [
  {
    title: '1. 게임 목표와 진행',
    blocks: [
      { t: 'p', text: '목표: 스테이지 50개를 차례로 깨서 말랑마을을 지키기!', bold: true },
      { t: 'gap', h: 6 },
      { t: 'row', icon: { k: 'text', id: '①' }, title: '움직이며 피하기', text: '이동만 직접 해요. 공격은 가까운 곰팡이를 향해 자동으로 나가요.' },
      { t: 'row', icon: { k: 'gem', id: 'mint' }, title: '떡고물 모으기', text: '곰팡이를 잡으면 경험치 구슬이 떨어져요. 가까이 가면 빨려 들어와요.' },
      { t: 'row', icon: { k: 'text', id: '↑' }, title: '레벨업 카드 고르기', text: '경험치가 차면 게임이 멈추고 강화 카드 3장 중 1장을 골라요.' },
      { t: 'row', icon: { k: 'text', id: '⏱' }, title: '스테이지 보스를 잡아라', text: `레벨 상한에 닿으면 왕곰팡이가 나와요. 쓰러뜨리면 스테이지 클리어!` },
      { t: 'row', icon: { k: 'text', id: '♥' }, title: '체력 0이면 다시 도전', text: '그 스테이지를 레벨 1부터 다시 해요. 클리어 기록과 장비는 이 기기에 저장돼요.' },
    ],
  },
  {
    title: '2. 적 5종류',
    blocks: [
      { t: 'p', text: '스테이지가 올라가면 새로운 적이 쌓여서 나와요. 종류마다 왕도 달라요!', size: 16 },
      { t: 'row', icon: { k: 'enemy', id: 'blob' }, title: '곰팡이 군단 (1스테이지~)', text: '포자·동글·날쌘·덩어리·분열 5종. 왕은 왕곰팡이예요.', compact: true },
      { t: 'row', icon: { k: 'enemy', id: 'rat' }, title: '방앗간 쥐 (11스테이지~)', text: '빠르게 무리 지어 몰려오고, 줄지어 돌진하는 쥐도 있어요. 왕은 쥐 대장!', compact: true },
      { t: 'row', icon: { k: 'enemy', id: 'stale' }, title: '굳은 떡 (21스테이지~)', text: '느리고 단단해요. 가루 떡은 쓰러지면 부스러기 셋으로 흩어져요. 왕은 돌떡 대왕!', compact: true },
      { t: 'row', icon: { k: 'enemy', id: 'magpie' }, title: '까치 (31스테이지~)', text: '빙빙 돌다 급강하해요. 도둑 까치는 경험치 구슬을 훔쳐 가요(잡으면 돌려줘요). 왕은 까치 대장!', compact: true },
      { t: 'row', icon: { k: 'enemy', id: 'wisp' }, title: '도깨비불 (41스테이지~)', text: '둥둥 떠다녀요. 불꽃 도깨비불은 멀리서 불꽃을 쏴요! 왕은 도깨비 대왕!', compact: true },
      { t: 'gap', h: 6 },
      { t: 'p', text: '적과 닿으면 체력이 줄어요. 맞은 뒤에는 잠깐 깜빡이며 무적이에요.', size: 16 },
      { t: 'p', text: '떡이 레벨업할수록 적도 더 단단하고 아프고 많아져요!', size: 16, color: '#e0705a', bold: true },
    ],
  },
  {
    title: '3. 무기 6종',
    blocks: [
      { t: 'p', text: `처음엔 떡꼬치뿐! 레벨업 카드로 새 무기를 얻거나 무기 레벨(최대 ${W.maxLevel})을 올려요.`, size: 16 },
      { t: 'row', icon: { k: 'weapon', id: 'skewer' }, title: W.skewer.name, text: '가장 가까운 적에게 알갱이를 빠르게 쏴요. 멀리 있는 적에게 좋아요.', compact: true },
      { t: 'row', icon: { k: 'weapon', id: 'dango' }, title: W.dango.name, text: '떡 주위를 도는 경단이 닿는 적을 때려요. 달라붙는 적에게 좋아요.', compact: true },
      { t: 'row', icon: { k: 'weapon', id: 'sikhye' }, title: W.sikhye.name, text: '적 위에 웅덩이를 던져요. 안에 있으면 느려지고 조금씩 아파요.', compact: true },
      { t: 'row', icon: { k: 'weapon', id: 'songpyeon' }, title: W.songpyeon.name, text: '날아갔다 돌아오며 길 위의 적을 모두 뚫어요. 줄지은 적에게 좋아요.', compact: true },
      { t: 'row', icon: { k: 'weapon', id: 'sauce' }, title: W.sauce.name, text: '매운 소스를 던져 터뜨려요. 맞은 적은 한동안 불타요.', compact: true },
      { t: 'row', icon: { k: 'weapon', id: 'garae' }, title: W.garae.name, text: '구운 가래떡을 크게 휘둘러 가까운 적을 쓸어요. 레벨 5는 두 번!', compact: true },
    ],
  },
  {
    title: '4. 강화 카드',
    blocks: [
      { t: 'p', text: `등급: 일반 ${rar[0].weight}% / 희귀 ${rar[1].weight}% / 영웅 ${rar[2].weight}%. 높을수록 효과가 커요.`, size: 16 },
      { t: 'p', text: `강화 카드는 모두 ${Object.keys(C.upgrades.list).length}종이에요.`, size: 16 },
      { t: 'row', icon: { k: 'text', id: '장비' }, title: '떡피 · 고물 · 참기름 · 고명', text: '최대 체력 / 획득 범위 / 이동 속도 / 공격력(모든 무기)', compact: true },
      { t: 'row', icon: { k: 'text', id: '방어' }, title: '쑥 방패 · 깨소금', text: '받는 피해 감소 / 치명타 확률(피해 2배)', compact: true },
      { t: 'row', icon: { k: 'text', id: '능력' }, title: '재빠른 손 · 여러 갈래 · 꿰뚫는 알갱이 · 멀리 던지기 · 스킬 가속', text: '공격 속도, 떡꼬치 발사체·관통, 사거리, 스킬 쿨타임', compact: true },
      { t: 'row', icon: { k: 'text', id: '생존' }, title: '말랑 숨결 · 날쌘 몸놀림', text: '체력 자동 회복 / 맞은 뒤 무적 시간 증가', compact: true },
      { t: 'row', icon: { k: 'text', id: '전투' }, title: '떡즙 · 치명 강타 · 말랑 방패 · 곰팡이 사냥꾼 · 간식 상자', text: '처치 시 회복 / 치명타 피해 / 보호막 재생 / 보스·큰 곰팡이 피해 / 아이템 자주', compact: true },
      { t: 'row', icon: { k: 'text', id: '성장' }, title: '떡고물 주머니', text: '얻는 경험치를 늘려 더 빨리 레벨업해요', compact: true },
      { t: 'row', icon: { k: 'text', id: '간식' }, title: '말랑 간식', text: '체력 회복. 가득하면 넘친 만큼 파란 보호막이 돼요', compact: true },
      { t: 'row', icon: { k: 'text', id: '무기' }, title: '무기 카드', text: `새 무기를 얻거나 무기 레벨을 올려요. 레벨 ${W.guaranteeUntilLevel}까지는 첫 장이 꼭 무기 카드예요.` },
    ],
  },
  {
    title: '5. 맵 위의 아이템 10종',
    blocks: [
      { t: 'p', text: `맵에 나타났다가 약 ${C.items.lifeTime}초 뒤 사라져요. 가까이 가서 먹으세요!`, size: 16 },
      { t: 'row', icon: { k: 'item', id: 'bomb' }, title: I.bomb.name, text: '주변 적을 한 번에 처치(왕곰팡이는 일부만)', compact: true },
      { t: 'row', icon: { k: 'item', id: 'ice' }, title: I.ice.name, text: `적이 ${I.ice.duration}초 동안 멈춰요`, compact: true },
      { t: 'row', icon: { k: 'item', id: 'shield' }, title: I.shield.name, text: `${I.shield.duration}초 동안 피해를 받지 않아요`, compact: true },
      { t: 'row', icon: { k: 'item', id: 'speed' }, title: I.speed.name, text: `${I.speed.duration}초 동안 이동이 빨라져요`, compact: true },
      { t: 'row', icon: { k: 'item', id: 'heal' }, title: I.heal.name, text: `체력 ${I.heal.amount} 회복, 가득하면 보호막으로`, compact: true },
      { t: 'row', icon: { k: 'item', id: 'rapid' }, title: I.rapid.name, text: `${I.rapid.duration}초 동안 공격이 빨라져요`, compact: true },
      { t: 'row', icon: { k: 'item', id: 'multi' }, title: I.multi.name, text: `${I.multi.duration}초 동안 떡꼬치 발사체 +${I.multi.extraProjectiles}`, compact: true },
      { t: 'row', icon: { k: 'item', id: 'slow' }, title: I.slow.name, text: `${I.slow.duration}초 동안 적이 느려져요`, compact: true },
      { t: 'row', icon: { k: 'item', id: 'magnet' }, title: I.magnet.name, text: '주변의 경험치 구슬을 전부 끌어당겨 먹어요', compact: true },
      { t: 'row', icon: { k: 'item', id: 'tteokbokki' }, title: I.tteokbokki.name, text: `체력 조금 회복 + ${I.tteokbokki.duration}초 동안 매운맛(공격 ${Math.round((I.tteokbokki.damageMul - 1) * 100)}% 세짐)`, compact: true },
    ],
  },
  {
    title: '6. 특수 스킬 ①',
    blocks: [
      { t: 'p', text: `스킬은 10종! 레벨 ${S.unlockLevels.join(' · ')}에 스킬 카드가 나와요. 최대 ${S.maxSlots}개까지 가질 수 있고, 화면 아래 버튼·단축키로 써요.`, size: 16 },
      { t: 'row', icon: { k: 'skill', id: 'petals' }, title: S.petals.name, text: '꽃잎이 적을 밀어내며 때려요. 위기 탈출용!', compact: true },
      { t: 'row', icon: { k: 'skill', id: 'timestop' }, title: S.timestop.name, text: '적이 얼어붙고 떡은 더 빨리 공격해요.', compact: true },
      { t: 'row', icon: { k: 'skill', id: 'giant' }, title: S.giant.name, text: '커지고 무적! 부딪힌 적을 짓눌러요.', compact: true },
      { t: 'row', icon: { k: 'skill', id: 'mallet' }, title: S.mallet.name, text: '떡메로 땅을 내리쳐 충격파로 크게 때리고 멈춰요.', compact: true },
      { t: 'row', icon: { k: 'skill', id: 'firework' }, title: S.firework.name, text: '불꽃을 쏘아 올려 적 위에서 펑펑 터뜨려요.', compact: true },
    ],
  },
  {
    title: '6. 특수 스킬 ②와 보스',
    blocks: [
      { t: 'row', icon: { k: 'skill', id: 'lightning' }, title: S.lightning.name, text: '여러 마리에게 번개가 연달아 내리꽂혀요.', compact: true },
      { t: 'row', icon: { k: 'skill', id: 'meteor' }, title: S.meteor.name, text: '별똥별이 쏟아져요. 떨어질 자리가 먼저 표시돼요.', compact: true },
      { t: 'row', icon: { k: 'skill', id: 'nectar' }, title: S.nectar.name, text: '체력을 크게 채우고 잠깐 안전해져요.', compact: true },
      { t: 'row', icon: { k: 'skill', id: 'vortex' }, title: S.vortex.name, text: '적을 한곳으로 끌어모아 계속 때려요.', compact: true },
      { t: 'row', icon: { k: 'skill', id: 'frost' }, title: S.frost.name, text: '차가운 바람으로 적을 꽁꽁 얼려요.', compact: true },
      { t: 'gap', h: 4 },
      { t: 'h', text: '보스 상대하는 법' },
      { t: 'p', text: '· 빨간 길이 깜빡이면 곧 돌진! 옆으로 피하세요.', size: 16 },
      { t: 'p', text: '· 졸개가 소환되면 먼저 정리하고, 틈틈이 보스를 때려요.', size: 16 },
      { t: 'p', text: '· 보스마다 고유 기술이 있어요. 몸이 빛나면 곧 발동! 바닥의 빨간 경고를 보고 피하세요.', size: 16 },
      { t: 'p', text: '· 화면 가장자리 화살표는 구슬을 훔친 까치(노랑)와 불꽃을 쏘려는 도깨비불(보라)이에요.', size: 16 },
    ],
  },
  {
    title: '7. 스테이지와 떡 장비',
    blocks: [
      { t: 'p', text: `스테이지는 ${C.stage.count}개! 10스테이지마다 레벨 상한이 10씩 올라요 (1~10스테이지 Lv10 … 41~50스테이지 Lv50).`, size: 16 },
      { t: 'row', icon: { k: 'text', id: '작' }, title: '작은 왕곰팡이', text: `레벨 ${C.stage.miniBossEvery}마다(Lv10 스테이지는 레벨 5) 나와요. 잡으면 특수 카드!`, compact: true },
      { t: 'row', icon: { k: 'text', id: '왕' }, title: '스테이지 보스', text: '상한 레벨(또는 10분)에 나와요. 쓰러뜨리면 클리어!', compact: true },
      { t: 'row', icon: { k: 'text', id: '★' }, title: '별과 포인트', text: `클리어하면 별 1~3개. 포인트는 별 1개 ${C.stage.starPoints[1]} · 2개 ${C.stage.starPoints[2]} · 3개 ${C.stage.starPoints[3]}개, 별이 늘면 차액을 받아요.`, compact: true },
      { t: 'gap', h: 4 },
      { t: 'h', text: '떡 장비 강화 (시작 화면)' },
      { t: 'row', icon: { k: 'text', id: '스탯' }, title: '힘 · 민첩 · 체력 · 행운 · 지혜', text: '공격력 / 이동 / 최대 체력 / 치명타·좋은 카드 / 경험치', compact: true },
      { t: 'row', icon: { k: 'text', id: '장비' }, title: '모자 · 저고리 · 바지 · 꽃신 · 방망이', text: '시작 보호막 / 피해 감소 / 체력 회복 / 획득 범위 / 공격 속도', compact: true },
      { t: 'p', text: '강화 카드와 스킬은 스테이지가 바뀌면 처음으로 돌아가지만, 포인트로 올린 능력치는 계속 남아요!', size: 15, color: '#e0705a', bold: true },
    ],
  },
  {
    title: '8. 별점 · 스킨 · 꾸미기 · 설정',
    blocks: [
      { t: 'row', icon: { k: 'text', id: '★' }, title: '별 3개 모으기', text: '★1 클리어 · ★2 기준 시간 안에 클리어 · ★3 기준 시간 안 + 적게 맞기. 시작 화면의 스테이지 숫자를 눌러 고르면 별이 보여요.', compact: true },
      { t: 'row', icon: { k: 'text', id: '떡' }, title: '떡 스킨 12종', text: '스테이지를 클리어할 때마다 봉인이 풀려요. 이름은 보이고 그림은 흑백이에요. 능력은 모두 같아요.', compact: true },
      { t: 'row', icon: { k: 'text', id: '상자' }, title: '떡 상자 · 꾸미기', text: '3·6·9번째 스테이지를 처음 깨면 떡 상자, 10의 배수는 황금 상자! "꾸미기"에서 열어 24종을 모아요. 영웅·전설은 능력치도 붙어요. 하루 한 번 "오늘의 시루"도 받아요.', compact: true },
      { t: 'row', icon: { k: 'text', id: '계열' }, title: '근접 · 원거리 · 탱커', text: '같은 계열 무기·스킬·카드를 3개, 6개 모으면 보너스가 열려요. 화면 위 칩에서 확인해요.', compact: true },
      { t: 'row', icon: { k: 'text', id: '장비' }, title: '장비 입히기', text: '장비를 올리면 떡이 모자·고름·꽃신을 입어요. 설정에서 켜고 끌 수 있어요. 장비 화면의 −로 되돌릴 수도 있어요.', compact: true },
      { t: 'row', icon: { k: 'text', id: '설정' }, title: '설정 · 기록 보관', text: '음악·효과음·진동·장비 입히기. 기록은 "백업 코드"로 복사해 두면 폰을 바꾸거나 데이터가 지워져도 되살릴 수 있어요.', compact: true },
    ],
  },
  {
    title: '9. 꿀팁',
    blocks: [
      { t: 'row', icon: { k: 'text', id: '1' }, title: '계속 움직이기', text: '멈춰 있으면 적에게 둘러싸여요. 넓은 곳으로 빙글빙글 돌며 피하세요.' },
      { t: 'row', icon: { k: 'text', id: '2' }, title: '구슬은 놓치지 않기', text: '구슬이 많이 쌓일수록 레벨업이 빨라요. 안전할 때 모으세요.' },
      { t: 'row', icon: { k: 'text', id: '3' }, title: '무기를 섞어 쓰기', text: '멀리(떡꼬치) + 가까이(경단) + 무리(식혜) 조합이 든든해요.' },
      { t: 'row', icon: { k: 'text', id: '4' }, title: '스킬은 아끼지 말기', text: '쿨타임이 돌아오면 바로 쓰는 게 좋아요. 위기 전에 먼저!' },
      { t: 'row', icon: { k: 'text', id: '5' }, title: '체력이 가득이면 간식도 OK', text: '넘친 회복은 보호막이 되어 한 번 더 지켜 줘요.' },
    ],
  },
];
