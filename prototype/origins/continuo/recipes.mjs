// Provisional batch size and duration. One active batch per locality.
export const RECIPE = Object.freeze({ wood: 2, boards: 1, hours: 12, artisans: 1 });

export const products = Object.freeze({
  boards: RECIPE.boards, charcoal: 3, copper: 1, tin: 1, bronze: 4, bronzeGear: 1,
});

export function materials(product = 'boards') {
  switch (product) {
    case 'boards':
    case 'charcoal': return { wood: RECIPE.wood };
    case 'copper': return { ore: 2, charcoal: 1 };
    case 'tin': return { tinOre: 2, charcoal: 1 };
    case 'bronze': return { copper: 3, tin: 1, charcoal: 1 };
    case 'bronzeGear': return { bronze: 1 };
    default: throw Error('Producto desconocido.');
  }
}
