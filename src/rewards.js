// 상자를 주는 '지급 통로'. 상자가 늘어나는 곳은 모두 여기를 지나가요.
// 나중에 광고 보상·결제 상품이 생겨도 이 함수만 부르면 돼요. (저장은 부른 쪽에서 해요)
export const REWARD_SOURCES = ['stage', 'daily', 'welcome', 'gift', 'ad', 'purchase'];

// reward: { normal, gold } (없는 칸은 0). 반환: 실제로 준 개수
export function grantReward(meta, reward, source) {
  if (!REWARD_SOURCES.includes(source)) throw new Error(`알 수 없는 지급처: ${source}`);
  const normal = Math.max(0, Math.floor(reward?.normal || 0));
  const gold = Math.max(0, Math.floor(reward?.gold || 0));
  meta.cos.boxes += normal;
  meta.cos.gold += gold;
  return { normal, gold };
}
