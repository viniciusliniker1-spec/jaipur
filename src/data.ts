export const GOODS = [
  { id: 'diamond', name: 'Diamante',  cards: 6,  tokens: [7,7,5,5,5],              minSell: 2, color: '#96192A' },
  { id: 'gold',    name: 'Ouro',      cards: 6,  tokens: [6,6,5,5,5],              minSell: 2, color: '#BC8A26' },
  { id: 'silver',  name: 'Prata',     cards: 6,  tokens: [5,5,5,5,5],              minSell: 2, color: '#808A96' },
  { id: 'cloth',   name: 'Tecido',    cards: 8,  tokens: [5,3,3,2,2,1,1],          minSell: 1, color: '#6C428A' },
  { id: 'spice',   name: 'Especiaria',cards: 8,  tokens: [5,3,3,2,2,1,1],          minSell: 1, color: '#3A7644' },
  { id: 'leather', name: 'Couro',     cards: 10, tokens: [4,3,2,1,1,1,1,1,1],      minSell: 1, color: '#7A5436' }
] as const;

export const CAMELS = { cards: 11, tokenValue: 5 };
export const BONUS = { 3: [3,3,2,2,2,1,1], 4: [6,6,5,5,4,4], 5: [10,10,9,8,8] };
export const SEALS_TO_WIN = 2;
export const HAND_LIMIT = 7;
export const MARKET_SIZE = 5;

export type GoodId = (typeof GOODS)[number]['id'];
export type Card = GoodId | 'camel';
export type BonusKind = 3 | 4 | 5;

export const GOOD_IDS: readonly GoodId[] = GOODS.map((g) => g.id);

export function goodInfo(id: GoodId) {
  const g = GOODS.find((x) => x.id === id);
  if (!g) throw new Error(`Mercadoria desconhecida: ${id}`);
  return g;
}

export function isGood(c: Card): c is GoodId {
  return c !== 'camel';
}
