// Every card in Kilnheart. Heat is the twist: fire cards stoke the kiln,
// attacks hit harder while it is hot, glaze cards cool you down and shield.
export const CARDS = {
  strike:      { name:'Clay Strike', cost:1, type:'attack', art:'🏺', text:'Deal 6 damage. +1 Heat.', dmg:6, heat:1 },
  guard:       { name:'Glaze Guard', cost:1, type:'skill', art:'🛡️', text:'Gain 7 Block. Cool 1.', block:7, heat:-1 },
  ember:      { name:'Ember Jab', cost:0, type:'attack', art:'🔥', text:'Deal 3 damage. +2 Heat. Exhaust.', dmg:3, heat:2, exhaust:true },
  shard:      { name:'Shard Throw', cost:1, type:'attack', art:'🗡️', text:'Deal 4 damage twice.', dmg:4, hits:2 },
  bellows:    { name:'Bellows Breath', cost:1, type:'skill', art:'💨', text:'+3 Heat. Draw 2 cards.', heat:3, draw:2 },
  kilnwall:   { name:'Kiln Wall', cost:2, type:'skill', art:'🧱', text:'Gain 14 Block. Cool 2.', block:14, heat:-2 },
  melt:       { name:'Meltwater', cost:1, type:'skill', art:'💧', text:'Cool 4. Gain 5 Block. Draw 1.', heat:-4, block:5, draw:1 },
  crackle:    { name:'Crackle Glaze', cost:1, type:'attack', art:'⚡', text:'Deal 5. Apply 2 Vulnerable.', dmg:5, vuln:2 },
  soften:     { name:'Soften Clay', cost:1, type:'skill', art:'🫠', text:'Apply 2 Weak to ALL. Cool 1.', weakAll:2, heat:-1 },
  anvil:      { name:'Anvil Drop', cost:2, type:'attack', art:'⚒️', text:'Deal 16 damage. +2 Heat.', dmg:16, heat:2 },
  firestorm:  { name:'Firestorm', cost:2, type:'attack', art:'🌋', text:'Deal 9 to ALL enemies. +3 Heat.', dmgAll:9, heat:3 },
  temper:     { name:'Temper', cost:1, type:'power', art:'♨️', text:'Power: attacks deal +2. Exhaust.', strength:2, exhaust:true },
  glazeCoat:  { name:'Glaze Coat', cost:1, type:'power', art:'✨', text:'Power: gain 4 Block each turn. Exhaust.', blockPerTurn:4, exhaust:true },
  deepfire:   { name:'Deep Fire', cost:0, type:'skill', art:'🕯️', text:'Gain 1 Energy. +2 Heat. Exhaust.', energy:1, heat:2, exhaust:true },
  mend:       { name:'Mend Cracks', cost:1, type:'skill', art:'🩹', text:'Heal 6. Cool 2. Exhaust.', heal:6, heat:-2, exhaust:true },
  spin:       { name:'Potter Spin', cost:1, type:'skill', art:'🌀', text:'Draw 3. Discard 1 at random.', draw:3, discardRandom:1 },
  magma:      { name:'Magma Fist', cost:2, type:'attack', art:'👊', text:'Deal 8, plus 2 per Heat.', dmg:8, dmgPerHeat:2 },
  ashveil:    { name:'Ash Veil', cost:1, type:'skill', art:'🌫️', text:'Gain 6 Block. Apply 1 Weak.', block:6, weak:1 },
  kilnheart:  { name:'KILNHEART', cost:3, type:'attack', art:'❤️‍🔥', text:'Deal 24. Set Heat to 8. Exhaust.', dmg:24, setHeat:8, exhaust:true },
  quench:     { name:'Quench', cost:0, type:'skill', art:'🧊', text:'Cool 5. Gain 3 Block.', heat:-5, block:3 },
  twin:       { name:'Twin Vessels', cost:1, type:'attack', art:'⚱️', text:'Deal 3 to ALL, twice.', dmgAll:3, hits:2 },
  stoke:      { name:'Stoke', cost:0, type:'skill', art:'🪵', text:'+2 Heat. Draw 1.', heat:2, draw:1 },
  ironclay:   { name:'Iron Clay', cost:2, type:'skill', art:'🪨', text:'Gain 10 Block. +1 Strength. Exhaust.', block:10, strength:1, exhaust:true },
  sunder:     { name:'Sunder', cost:1, type:'attack', art:'💥', text:'Deal 7. If Heat 6+, deal 7 more.', dmg:7, hotBonus:7 },
};
export const STARTER_DECK = ['strike','strike','strike','strike','guard','guard','guard','ember','shard','bellows'];
export const REWARD_POOL = ['shard','crackle','soften','anvil','firestorm','temper','glazeCoat','deepfire','mend','spin','magma','ashveil','quench','twin','stoke','ironclay','sunder','kilnwall','melt','kilnheart'];
export const RELICS = [
  { id:'mitt', art:'🧤', name:'Asbestos Mitt', text:'Overheat cracks deal no damage.' },
  { id:'wheel', art:'🎡', name:'Smooth Wheel', text:'Draw 6 cards on turn 1.' },
  { id:'coin', art:'🪙', name:'Fired Coin', text:'+40 gold now, +8 after battles.' },
  { id:'heart', art:'🫀', name:'Second Heart', text:'+12 Max HP, heal 12.' },
  { id:'bellows2', art:'🌬️', name:'Great Bellows', text:'Start battles at 4 Heat.' },
  { id:'glaze', art:'🍶', name:'Thick Glaze', text:'Start battles with 8 Block.' },
];
