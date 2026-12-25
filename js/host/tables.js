// What the house offers. Small enough for phones to load.
/** Fourteen colours, one per seat; every colour also carries a character from the player's name. */
export const COLORS = ['red', 'teal', 'mustard', 'navy', 'pink', 'olive', 'cream', 'orange', 'purple', 'black', 'sky', 'brown', 'mint', 'grey'];
/** Every table in the house. `open:false` tables are still being built. */
export const TABLES = [
  { id: 'roulette', room: 'A', min: 1, open: true }, { id: 'blackjack', room: 'A', min: 1 }, { id: 'horses', room: 'A', min: 2 },
  { id: 'holdem', room: 'B', min: 2 }, { id: 'auction', room: 'B', min: 3 }, { id: 'masks', room: 'B', min: 5 },
  { id: 'samebrain', room: 'C', min: 2, open: true }, { id: 'dice', room: 'C', min: 1 }, { id: 'painter', room: 'C', min: 4 }, { id: 'bar', room: 'C', min: 2 },
];
