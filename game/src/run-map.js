// A branching road of rooms. Every run draws a new map from its seed,
// and every road ends at the boss that ends the run, one way or another.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function nextRandom() {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const ROOM_ICONS = { battle:'⚔️', elite:'💀', rest:'🏕️', shop:'🛒', event:'❓', boss:'👹', start:'🏺' };
export const ROOM_NAMES = { battle:'Battle', elite:'Elite', rest:'Rest site', shop:'Shop', event:'Mystery', boss:'BOSS', start:'Kiln door' };
export function buildRunMap(rng) {
  const floors = [];
  const kinds = ['battle','battle','event','battle','shop','battle','elite','rest','battle'];
  for (let f = 0; f < kinds.length; f++) {
    const width = f === 0 ? 2 : 2 + Math.floor(rng() * 2);
    const row = [];
    for (let i = 0; i < width; i++) {
      let kind = kinds[f];
      if (f > 1 && f < 7 && rng() < 0.22) kind = ['event','shop','rest','elite'][Math.floor(rng() * 4)];
      row.push({ id:`${f}-${i}`, floor:f, lane:i, kind, x:0, y:0, next:[], done:false });
    }
    floors.push(row);
  }
  floors.push([{ id:'boss', floor:kinds.length, lane:0, kind:'boss', x:0, y:0, next:[], done:false }]);
  for (let f = 0; f < floors.length; f++) {
    const row = floors[f];
    row.forEach((node, i) => {
      node.x = 90 + f * 118;
      node.y = 280 + (i - (row.length - 1) / 2) * 150 + (rng() * 30 - 15);
      if (f + 1 < floors.length) {
        const nextRow = floors[f + 1];
        const near = nextRow.filter(n => Math.abs(n.lane - i) <= 1);
        node.next = (near.length ? near : nextRow).map(n => n.id);
        if (node.next.length > 1 && rng() < 0.3) node.next = [node.next[Math.floor(rng() * node.next.length)]];
      }
    });
  }
  return floors.flat();
}
