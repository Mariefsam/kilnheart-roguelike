// Enemies telegraph every move. Intents make you plan around the kiln:
// block the slam, race the buffer, cool down before the soak.
export const ENEMIES = {
  imp:     { name:'Cinder Imp', face:'👺', hp:30, moves:[['attack',7],['attack',9],['buff',2],['attack',11]] },
  sprite:  { name:'Ash Sprite', face:'🧚', hp:24, moves:[['attack',5],['debuff',1],['attack',8],['attack',5]] },
  golem:   { name:'Slag Golem', face:'🗿', hp:52, moves:[['defend',10],['attack',12],['attack',15],['defend',8]] },
  witch:   { name:'Glaze Witch', face:'🧙‍♀️', hp:38, moves:[['debuff',1],['attack',10],['buff',3],['attack',13]] },
  hound:   { name:'Kiln Hound', face:'🐺', hp:36, moves:[['attack',8],['attack',8],['attack',14],['defend',6]] },
  brute:   { name:'Brick Brute', face:'🦍', hp:64, moves:[['attack',14],['defend',12],['attack',18],['buff',2]] },
  serpent: { name:'Steam Serpent', face:'🐍', hp:44, moves:[['attack',9],['debuff',1],['attack',16],['attack',9]] },
  boss:    { name:'THE FIRST FIRING', face:'👹', hp:150, moves:[['attack',16],['buff',3],['attack',22],['defend',18],['attack',26],['debuff',2]] },
};
export const BATTLES = [
  ['imp'], ['sprite','imp'], ['hound'], ['golem'], ['witch','sprite'],
  ['serpent'], ['brute'], ['hound','witch'], ['golem','imp'], ['serpent','hound'],
];
export const ELITES = [['brute','sprite'], ['golem','witch'], ['serpent','brute']];
export function intentLabel(move) {
  const [kind, n] = move;
  if (kind === 'attack') return { text:`⚔️ Attacks for ${n}`, calm:false };
  if (kind === 'defend') return { text:`🛡️ Gains ${n} Block`, calm:true };
  if (kind === 'buff') return { text:`💪 Strength +${n}`, calm:true };
  return { text:`☠️ Weakens you`, calm:false };
}
