// Vị trí hạt giống chuẩn: hạt giống 1 và 2 chỉ gặp nhau ở chung kết. seedOrder(8) = [1,8,4,5,2,7,3,6]
export function seedOrder(size: number): number[] {
  let order = [1];
  while (order.length < size) order = order.flatMap(s => [s, order.length * 2 + 1 - s]);
  return order;
}
export interface Pairing { round: number; slot: number; playerAId: string | null; playerBId: string | null; winnerId: string | null }

// Dựng nhánh đấu từ danh sách đã xếp hạt giống. Số người lẻ thì hạt giống cao được đi thẳng vòng sau.
export function buildBracket(players: string[]): Pairing[] {
  const size = 2 ** Math.ceil(Math.log2(Math.max(2, players.length))), order = seedOrder(size), rounds = Math.log2(size);
  const all: Pairing[] = [];
  for (let round = 0; round < rounds; round++) for (let slot = 0; slot < size / 2 ** (round + 1); slot++) all.push({ round, slot, playerAId: null, playerBId: null, winnerId: null });
  const at = (round: number, slot: number) => all.find(m => m.round === round && m.slot === slot)!;
  for (let slot = 0; slot < size / 2; slot++) {
    const m = at(0, slot), a = players[order[slot * 2]! - 1] ?? null, b = players[order[slot * 2 + 1]! - 1] ?? null;
    // playerA luôn là hạt giống cao hơn
    [m.playerAId, m.playerBId] = order[slot * 2]! < order[slot * 2 + 1]! ? [a, b] : [b, a];
    if (!m.playerBId) { m.winnerId = m.playerAId; if (rounds > 1) Object.assign(at(1, slot >> 1), { [slot % 2 ? 'playerBId' : 'playerAId']: m.winnerId }); }
  }
  return all;
}
// Hạng của người thua ở một vòng: thua chung kết là 2, bán kết là 3, tứ kết là 5…
export const placeOfLoser = (round: number, rounds: number) => (round === rounds - 1 ? 2 : 2 ** (rounds - round - 1) + 1);
export const PRIZES: Record<number, number> = { 1: 500, 2: 250, 3: 120 };
