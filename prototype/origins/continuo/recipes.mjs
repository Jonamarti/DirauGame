// Provisional batch size and duration. One active batch per locality.
export const RECIPE = Object.freeze({ wood: 2, boards: 1, hours: 12, artisans: 1 });

export const products = Object.freeze({ boards: RECIPE.boards, charcoal: 3, copper: 1 });

export function materials(product) {
  return product === 'copper' ? {ore:2, charcoal:1} : {wood:RECIPE.wood};
}
