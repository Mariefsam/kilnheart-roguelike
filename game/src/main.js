// Kilnheart: a roguelike deckbuilder about a clay golem with a kiln for a heart.
// Fire cards stoke the kiln and attacks hit harder while it burns, but at
// 9 Heat you crack. Glaze cards cool you down. Cross the map, draft a deck,
// read every enemy intent, and face the First Firing.
import { CARDS, STARTER_DECK, REWARD_POOL, RELICS } from './card-catalog.js';
import { ENEMIES, BATTLES, ELITES, intentLabel } from './enemy-catalog.js';
import { mulberry32, buildRunMap, ROOM_ICONS, ROOM_NAMES } from './run-map.js';
import { sfx, setSound } from './audio-synth.js';
import { stageShot } from './shots-staging.js';

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || (Date.now() % 100000));
let rng = mulberry32(seed);
const screenEl = document.getElementById('screen');
const toastEl = document.getElementById('toast');
let soundOn = true;

const G = {
  screen: 'title', hp: 72, maxHp: 72, gold: 60, deck: [], relics: [],
  map: [], current: null, battle: null, reward: null, shop: null,
  event: null, restChoices: null, battlesWon: 0, cardsPlayed: 0, seed,
};
const hasRelic = id => G.relics.some(r => r.id === id);
const shuffle = arr => { for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [arr[i], arr[j]] = [arr[j], arr[i]]; } return arr; };
const pick = arr => arr[Math.floor(rng() * arr.length)];
function toast(msg) { toastEl.textContent = msg; toastEl.style.opacity = 1; setTimeout(() => toastEl.style.opacity = 0, 1600); }
function fitStage() { const s = Math.min(innerWidth / 1280, innerHeight / 720); document.getElementById('stage').style.transform = `scale(${s})`; }
addEventListener('resize', fitStage); fitStage();

function newRun() {
  rng = mulberry32(G.seed);
  G.hp = 72; G.maxHp = 72; G.gold = 60; G.relics = []; G.battlesWon = 0; G.cardsPlayed = 0;
  G.deck = STARTER_DECK.map(id => ({ id, up: false }));
  G.map = buildRunMap(rng); G.current = null; G.battle = null;
  G.screen = 'map'; render();
}
function cardDef(inst) { return CARDS[inst.id]; }
function cardText(inst) {
  const c = cardDef(inst);
  return inst.up ? c.text.replace(/\d+/, n => Number(n) + 3) + ' Upgraded.' : c.text;
}
function topbar() {
  document.getElementById('run-stats').innerHTML =
    `<span class="hp">❤️ ${G.hp}/${G.maxHp}</span><span class="gold">🪙 ${G.gold}</span>` +
    `<span class="deck">🃏 Deck ${G.deck.length}</span><span>🏺 Seed ${G.seed}</span>`;
  const floors = 10, done = G.map.filter(n => n.done).length;
  document.getElementById('run-progress').innerHTML =
    Array.from({ length: floors }, (_, i) => `<i class="${i < done ? 'done' : i === done ? 'now' : ''}"></i>`).join('');
}
function relicRow() {
  return G.relics.length ? `<div class="relic-row">${G.relics.map(r => `<span class="relic" title="${r.text}">${r.art} ${r.name}</span>`).join('')}</div>` : '';
}
function cardHtml(inst, i, extra = '') {
  const c = cardDef(inst);
  const unplayable = G.battle && c.cost > G.battle.energy;
  return `<button class="card ${c.type} ${unplayable ? 'unplayable' : ''} ${extra}" data-card="${i}">
    <span class="cost">${c.cost}</span><div class="cname">${c.name}${inst.up ? '+' : ''}</div>
    <div class="art">${c.art}</div><div class="ctype">${c.type}</div>
    <div class="ctext">${cardText(inst)}</div><span class="key">${i + 1}</span></button>`;
}

// ---------- battle ----------
function startBattle(kind) {
  const group = kind === 'boss' ? ['boss'] : kind === 'elite' ? pick(ELITES) : pick(BATTLES);
  const scale = 1 + G.battlesWon * 0.06;
  G.battle = {
    kind, turn: 1, energy: 3, heat: hasRelic('bellows2') ? 4 : 2,
    block: hasRelic('glaze') ? 8 : 0, strength: 0, blockPerTurn: 0, weak: 0,
    hand: [], draw: shuffle(G.deck.map(c => ({ ...c }))), discard: [], exhaust: [],
    target: 0, busy: false, lastHit: -1, floats: [],
    enemies: group.map(id => {
      const e = ENEMIES[id];
      return { id, name: e.name, face: e.face, hp: Math.round(e.hp * scale), maxHp: Math.round(e.hp * scale),
        block: 0, strength: 0, vuln: 0, weak: 0, moveIdx: Math.floor(rng() * e.moves.length), moves: e.moves };
    }),
    log: [`<b>Turn 1.</b> The kiln glows at <b>${hasRelic('bellows2') ? 4 : 2} Heat</b>. Attacks gain +1 damage per 3 Heat.`],
  };
  drawCards(hasRelic('wheel') ? 6 : 5);
  G.screen = 'battle'; render();
}
function drawCards(n) {
  const b = G.battle;
  for (let i = 0; i < n; i++) {
    if (!b.draw.length) { b.draw = shuffle(b.discard); b.discard = []; if (!b.draw.length) break; b.log.push('Discard shuffled back into the deck.'); }
    if (b.hand.length < 10) b.hand.push(b.draw.pop());
  }
}
function logLine(html) { G.battle.log.unshift(html); G.battle.log = G.battle.log.slice(0, 7); }
function changeHeat(delta) {
  const b = G.battle;
  b.heat = Math.max(0, Math.min(10, b.heat + delta));
  if (b.heat >= 9) {
    const crack = hasRelic('mitt') ? 0 : 4;
    G.hp -= crack; b.heat = 5;
    logLine(`<span class="hurt">💥 OVERHEAT! Your clay cracks for ${crack} damage. Heat vents to 5.</span>`);
    sfx.hurt();
  }
}
function damageEnemy(e, base, label) {
  const b = G.battle;
  let dmg = base + b.strength + Math.floor(b.heat / 3);
  if (b.weak > 0) dmg = Math.floor(dmg * 0.75);
  if (e.vuln > 0) dmg = Math.floor(dmg * 1.5);
  const blocked = Math.min(e.block, dmg); e.block -= blocked; dmg -= blocked;
  e.hp -= dmg; b.lastHit = b.enemies.indexOf(e);
  b.floats.push({ idx: b.lastHit, text: dmg > 0 ? `-${dmg}` : 'BLOCKED' });
  logLine(`${label} hits <b>${e.name}</b> for <b>${dmg}</b>${blocked ? ` (${blocked} blocked)` : ''}. ${e.hp > 0 ? `${e.hp} HP left.` : '<span class="good">Shattered!</span>'}`);
  sfx.hit();
}
function playCard(i) {
  const b = G.battle; if (!b || b.busy) return;
  const inst = b.hand[i]; if (!inst) return;
  const c = cardDef(inst);
  if (c.cost > b.energy) { toast('Not enough Energy'); return; }
  b.energy -= c.cost; b.hand.splice(i, 1); G.cardsPlayed++;
  const up = inst.up ? 3 : 0;
  const alive = b.enemies.filter(e => e.hp > 0);
  let target = b.enemies[b.target]?.hp > 0 ? b.enemies[b.target] : alive[0];
  if (c.setHeat !== undefined) b.heat = c.setHeat;
  const hits = c.hits || 1;
  for (let h = 0; h < hits; h++) {
    if (c.dmg) damageEnemy(target, c.dmg + up + (c.dmgPerHeat ? c.dmgPerHeat * b.heat : 0) + (c.hotBonus && b.heat >= 6 ? c.hotBonus : 0), `${c.art} ${c.name}`);
    if (c.dmgAll) alive.filter(e => e.hp > 0).forEach(e => damageEnemy(e, c.dmgAll + up, `${c.art} ${c.name}`));
  }
  if (c.block) { b.block += c.block + up; logLine(`🛡️ ${c.name}: +${c.block + up} Block (now ${b.block}).`); sfx.block(); }
  if (c.vuln && target) { target.vuln += c.vuln; logLine(`🎯 ${target.name} is Vulnerable ${target.vuln}: takes 50% more.`); }
  if (c.weak && target) { target.weak += c.weak; logLine(`☠️ ${target.name} Weak ${target.weak}: attacks softer.`); }
  if (c.weakAll) alive.forEach(e => e.weak += c.weakAll);
  if (c.strength) { b.strength += c.strength; logLine(`💪 Strength ${b.strength}: every attack hits harder.`); }
  if (c.blockPerTurn) b.blockPerTurn += c.blockPerTurn;
  if (c.energy) b.energy += c.energy;
  if (c.heal) { G.hp = Math.min(G.maxHp, G.hp + c.heal); logLine(`<span class="good">🩹 Healed ${c.heal}. HP ${G.hp}/${G.maxHp}.</span>`); }
  if (c.draw) drawCards(c.draw);
  if (c.discardRandom && b.hand.length) { const d = b.hand.splice(Math.floor(rng() * b.hand.length), 1)[0]; b.discard.push(d); logLine(`🌀 Discarded ${cardDef(d).name}.`); }
  if (c.heat) { changeHeat(c.heat); if (c.heat > 0) sfx.fire(); }
  logLine(`<b>${c.art} ${c.name}</b> played. Energy ${b.energy}/3, Heat ${b.heat}/10.`);
  (c.exhaust ? b.exhaust : b.discard).push(inst);
  sfx.card();
  if (checkBattleEnd()) return;
  render();
  setTimeout(() => { if (G.battle) { G.battle.floats = []; render(); } }, 1150);
}
function checkBattleEnd() {
  const b = G.battle;
  if (G.hp <= 0) { G.screen = 'dead'; render(); return true; }
  if (b.enemies.every(e => e.hp <= 0)) {
    G.battlesWon++;
    const gold = (b.kind === 'elite' ? 45 : b.kind === 'boss' ? 0 : 22) + Math.floor(rng() * 14) + (hasRelic('coin') ? 8 : 0);
    G.gold += gold; sfx.win();
    if (b.kind === 'boss') { G.screen = 'victory'; render(); return true; }
    const choices = shuffle([...REWARD_POOL]).slice(0, 3).map(id => ({ id, up: false }));
    G.reward = { gold, choices, relic: b.kind === 'elite' ? pick(RELICS.filter(r => !hasRelic(r.id))) : null };
    G.screen = 'reward'; render(); return true;
  }
  return false;
}
async function endTurn() {
  const b = G.battle; if (!b || b.busy) return;
  b.busy = true; b.discard.push(...b.hand); b.hand = [];
  logLine(`<b>Turn ${b.turn} ends.</b> Enemies act on their intents.`);
  render();
  for (const e of b.enemies) {
    if (e.hp <= 0) continue;
    await new Promise(r => setTimeout(r, 420));
    const [kind, n] = e.moves[e.moveIdx % e.moves.length]; e.moveIdx++;
    e.block = 0;
    if (kind === 'attack') {
      let dmg = n + e.strength; if (e.weak > 0) dmg = Math.floor(dmg * 0.75);
      const blocked = Math.min(b.block, dmg); b.block -= blocked; dmg -= blocked;
      G.hp -= dmg; b.floats.push({ idx: -1, text: dmg > 0 ? `-${dmg}` : 'BLOCKED' });
      logLine(`<span class="hurt">${e.face} ${e.name} attacks for ${n + e.strength}: you take ${dmg}${blocked ? `, ${blocked} blocked` : ''}. HP ${Math.max(0, G.hp)}.</span>`);
      sfx.hurt();
    } else if (kind === 'defend') { e.block += n; logLine(`${e.face} ${e.name} gains ${n} Block.`); }
    else if (kind === 'buff') { e.strength += n; logLine(`${e.face} ${e.name} Strength +${n} (now ${e.strength}).`); }
    else { b.weak += 1; logLine(`☠️ ${e.name} weakens you: your attacks deal 25% less next turn.`); }
    if (e.vuln > 0) e.vuln--; if (e.weak > 0) e.weak--;
    render();
    if (G.hp <= 0) { G.screen = 'dead'; render(); return; }
  }
  b.turn++; b.energy = 3; b.block = b.blockPerTurn; b.floats = [];
  changeHeat(-1);
  drawCards(5);
  logLine(`<b>Turn ${b.turn}.</b> Energy refilled to 3, drew 5, kiln cools to ${b.heat} Heat.`);
  if (b.weak > 0) b.weak--;
  b.busy = false; render();
}

// ---------- rooms ----------
function availableNodes() {
  if (!G.current) return G.map.filter(n => n.floor === 0);
  const cur = G.map.find(n => n.id === G.current);
  return G.map.filter(n => cur.next.includes(n.id));
}
function enterNode(node) {
  node.done = true; G.current = node.id;
  if (node.kind === 'battle' || node.kind === 'elite' || node.kind === 'boss') startBattle(node.kind);
  else if (node.kind === 'rest') {
    G.restChoices = shuffle(G.deck.map((c, i) => i).filter(i => !G.deck[i].up)).slice(0, 3);
    G.screen = 'rest'; render();
  } else if (node.kind === 'shop') {
    G.shop = { cards: shuffle([...REWARD_POOL]).slice(0, 3).map(id => ({ id, price: 45 + Math.floor(rng() * 40), sold: false })), healed: false, removed: false };
    G.screen = 'shop'; render();
  } else {
    G.event = pick([
      { title:'The Cracked Kiln', text:'An old kiln still breathes. Stoke it with your own clay, or take the coals and run?',
        a:['Offer 8 HP, gain a relic', () => { G.hp -= 8; gainRelic(pick(RELICS.filter(r => !hasRelic(r.id)))); }],
        b:['Take 50 gold', () => { G.gold += 50; sfx.coin(); }] },
      { title:'A Potter Ghost', text:'She offers to reshape one card in your deck, for a price in gold or blood.',
        a:['Pay 40 gold, upgrade 2 cards', () => { if (G.gold >= 40) { G.gold -= 40; shuffle(G.deck).slice(0, 2).forEach(c => c.up = true); } }],
        b:['Walk away', () => {}] },
      { title:'Glaze River', text:'Cool glaze runs over hot stone. Bathe and mend, or bottle it for the road?',
        a:['Heal 18 HP', () => { G.hp = Math.min(G.maxHp, G.hp + 18); }],
        b:['Gain Mend Cracks card', () => G.deck.push({ id:'mend', up:false })] },
    ]);
    G.screen = 'event'; render();
  }
}
function gainRelic(relic) {
  if (!relic) return;
  G.relics.push(relic);
  if (relic.id === 'coin') G.gold += 40;
  if (relic.id === 'heart') { G.maxHp += 12; G.hp += 12; }
  toast(`Relic: ${relic.art} ${relic.name}`);
}

// ---------- render ----------
function render() {
  topbar();
  const s = G.screen;
  if (s === 'title') screenEl.innerHTML = `
    <div style="padding-top:56px"><h1 class="big">KILNHEART</h1>
    <p class="sub">A roguelike deckbuilder. You are a clay golem with a kiln for a heart:
    <b>fire cards stoke your Heat and attacks hit harder while you burn</b>, but at 9 Heat you crack.
    Glaze cards cool and shield. Draft a deck, read every enemy intent, cross the map of rooms,
    and face <b>THE FIRST FIRING</b>.</p>
    <div class="panel" style="width:760px;margin:18px auto;font-size:19px;line-height:1.5">
    🃏 Click a card to play it, click an enemy to target. Keys 1-9 play cards, E ends turn.<br>
    🔥 Energy 3 per turn. Draw 5. Deck, discard and exhaust piles are always on screen.<br>
    🗺️ Battles, elites, rest sites, shops and mysteries branch to one boss. Death ends the run.</div>
    <button class="big-btn" id="start">🏺 Start the run</button></div>`;
  else if (s === 'help') screenEl.innerHTML = `
    <h1 class="big" style="font-size:44px">HOW TO PLAY</h1>
    <div class="panel help-grid" style="margin-top:16px">
    <div>🔥 <b>Heat 0-10.</b> Attacks gain +1 damage per 3 Heat. At 9 Heat you crack for 4 and vent to 5. The kiln cools 1 each turn.</div>
    <div>⚔️ <b>Intents.</b> Every enemy shows its next move above its head. Block the slam, race the buffer.</div>
    <div>🃏 <b>Deck.</b> Win battles, draft 1 of 3 cards. Elites drop relics. Shops sell cards, healing and card removal.</div>
    <div>🛡️ <b>Block</b> absorbs damage and resets each turn. Vulnerable takes 50% more. Weak deals 25% less.</div>
    <div>⌨️ <b>Keys.</b> 1-9 play a card, E or Space ends the turn, click an enemy to target it.</div>
    <div>👹 <b>The road</b> is 9 rooms of branching choices, then the boss. Every seed draws a new map and new drafts.</div></div>
    <button class="big-btn" id="back">Back</button>`;
  else if (s === 'map') {
    const avail = availableNodes().map(n => n.id);
    const lines = G.map.flatMap(n => n.next.map(id => {
      const m = G.map.find(x => x.id === id);
      const hot = avail.includes(id) && (G.current === n.id || !G.current);
      return `<line x1="${n.x}" y1="${n.y}" x2="${m.x}" y2="${m.y}" stroke="${hot ? '#2ec4b6' : '#8a5a34'}" stroke-width="${hot ? 5 : 3}" stroke-dasharray="8 7"/>`;
    })).join('');
    screenEl.innerHTML = `<h1 class="big" style="font-size:38px">CHOOSE YOUR ROAD</h1>
      <p class="sub" style="margin:2px auto">Every road ends at the boss. Glowing rooms are open to you now.</p>${relicRow()}
      <div id="map-wrap"><svg id="map-svg" viewBox="0 0 1240 560">${lines}</svg>
      ${G.map.map(n => `<button class="map-node ${n.done ? 'done' : ''} ${avail.includes(n.id) ? 'avail' : ''}"
        style="left:${n.x}px;top:${n.y}px" data-node="${n.id}" ${avail.includes(n.id) ? '' : 'disabled'}>
        ${ROOM_ICONS[n.kind]}<small>${ROOM_NAMES[n.kind]}</small></button>`).join('')}</div>`;
  }
  else if (s === 'battle') {
    const b = G.battle;
    const heatPct = b.heat * 10;
    screenEl.innerHTML = `
    <div id="battle">
      <div class="fighter" id="hero">
        <div class="face">🏺</div><div class="name">You, the Kilnheart</div>
        <div class="hpbar"><i style="width:${Math.max(0, G.hp / G.maxHp * 100)}%"></i><span>❤️ ${Math.max(0, G.hp)} / ${G.maxHp}</span></div>
        <div class="badges">${b.block ? `<span class="badge block">🛡️ Block ${b.block}</span>` : ''}
        ${b.strength ? `<span class="badge">💪 Strength ${b.strength}</span>` : ''}
        ${b.weak ? `<span class="badge bad">☠️ Weak ${b.weak}</span>` : ''}</div>
        <div id="kiln"><div class="klabel">🔥 KILN HEAT <span id="heat-num">${b.heat}/10</span></div>
        <div id="heatbar"><i style="left:calc(${heatPct}% - 3px)"></i></div>
        <div style="font-size:14.5px;margin-top:5px">Attacks +${Math.floor(b.heat / 3)} dmg. Crack at 9!</div></div>
        ${b.floats.filter(f => f.idx === -1).map(f => `<div class="float-num" style="left:70px;top:60px">${f.text}</div>`).join('')}
      </div>
      <div id="enemies">${b.enemies.map((e, i) => {
        const intent = e.hp > 0 ? intentLabel(e.moves[e.moveIdx % e.moves.length]) : null;
        return `<div class="fighter enemy ${i === b.target ? 'target' : ''} ${e.hp <= 0 ? 'dead' : ''} ${i === b.lastHit ? 'shake' : ''}" data-enemy="${i}">
        ${intent ? `<div class="intent ${intent.calm ? 'calm' : ''}">${intent.text}</div>` : '<div class="intent calm">💀 Shattered</div>'}
        <div class="face">${e.face}</div><div class="name">${e.name}</div>
        <div class="hpbar"><i style="width:${Math.max(0, e.hp / e.maxHp * 100)}%"></i><span>❤️ ${Math.max(0, e.hp)} / ${e.maxHp}</span></div>
        <div class="badges">${e.block ? `<span class="badge block">🛡️ ${e.block}</span>` : ''}
        ${e.strength ? `<span class="badge bad">💪 +${e.strength}</span>` : ''}
        ${e.vuln ? `<span class="badge bad">🎯 Vuln ${e.vuln}</span>` : ''}
        ${e.weak ? `<span class="badge">☠️ Weak ${e.weak}</span>` : ''}</div>
        ${b.floats.filter(f => f.idx === i).map(f => `<div class="float-num" style="left:80px;top:90px">${f.text}</div>`).join('')}
        </div>`; }).join('')}</div>
      <div id="log"><h3>📜 TURN ${b.turn} LOG</h3>${b.log.map(l => `<p>${l}</p>`).join('')}</div>
    </div>
    <div id="hand-row">
      <div class="pile"><div class="stack">${b.draw.length}</div>Draw pile</div>
      <div id="hand">${b.hand.map((inst, i) => cardHtml(inst, i)).join('') || '<p class="sub">Hand empty. End the turn.</p>'}</div>
      <div id="energy"><div class="orb">⚡${b.energy}/3</div>
        <button id="end-turn" ${b.busy ? 'disabled' : ''}>End turn ⏭️</button></div>
      <div class="pile discard"><div class="stack">${b.discard.length}</div>Discard</div>
    </div>`;
  }
  else if (s === 'reward') {
    const r = G.reward;
    screenEl.innerHTML = `<h1 class="big" style="font-size:46px">🏆 VICTORY! +${r.gold} GOLD</h1>
      <p class="sub">Draft 1 card into your deck (${G.deck.length} cards), or skip to keep it lean.
      ${r.relic ? `Elite relic: <b>${r.relic.art} ${r.relic.name}</b>, ${r.relic.text}` : ''}</p>
      <div class="choice-row">${r.choices.map((inst, i) => cardHtml(inst, i)).join('')}</div>
      <button class="big-btn" id="skip-reward">Skip, keep deck lean</button>`;
  }
  else if (s === 'rest') screenEl.innerHTML = `<h1 class="big" style="font-size:46px">🏕️ REST SITE</h1>
    <p class="sub">Heal ${Math.round(G.maxHp * 0.3)} HP, or upgrade a card forever.</p>
    <button class="big-btn" id="rest-heal">❤️ Heal to ${Math.min(G.maxHp, G.hp + Math.round(G.maxHp * 0.3))}</button>
    <div class="choice-row">${G.restChoices.map(i => cardHtml(G.deck[i], i)).join('')}</div>`;
  else if (s === 'shop') {
    const sh = G.shop;
    screenEl.innerHTML = `<h1 class="big" style="font-size:46px">🛒 POTTER SHOP · 🪙 ${G.gold}</h1>
    <div class="choice-row">${sh.cards.map((item, i) => `<div class="shop-item">${cardHtml({ id:item.id, up:false }, i)}
      <div class="price">${item.sold ? 'SOLD' : `🪙 ${item.price}`}</div></div>`).join('')}</div>
    <div style="display:flex;gap:14px;justify-content:center;margin-top:14px">
      <button class="big-btn" id="shop-heal" ${sh.healed ? 'disabled' : ''}>❤️ Heal 20 for 50 gold</button>
      <button class="big-btn" id="shop-remove" ${sh.removed ? 'disabled' : ''}>🗑️ Remove a basic card, 75 gold</button>
      <button class="big-btn" id="shop-leave">Leave shop</button></div>`;
  }
  else if (s === 'event') {
    const ev = G.event;
    screenEl.innerHTML = `<div style="padding-top:70px"><h1 class="big" style="font-size:50px">❓ ${ev.title}</h1>
      <p class="sub" style="font-size:24px">${ev.text}</p>
      <button class="big-btn" id="event-a">${ev.a[0]}</button>
      <button class="big-btn" id="event-b">${ev.b[0]}</button></div>`;
  }
  else if (s === 'victory' || s === 'dead') {
    const won = s === 'victory';
    screenEl.innerHTML = `<div style="padding-top:60px"><h1 class="big">${won ? '👑 THE KILN SINGS' : '💀 SHATTERED'}</h1>
      <p class="sub" style="font-size:24px">${won
        ? 'The First Firing bows to the vessel that out-burned it. Your deck, your road, your fire.'
        : 'Your clay cools in the ash. The kiln remembers every card you drafted.'}</p>
      <div class="panel" style="width:640px;margin:18px auto;font-size:21px;line-height:1.6;text-align:center">
      Battles won <b>${G.battlesWon}</b> · Cards played <b>${G.cardsPlayed}</b> · Deck <b>${G.deck.length}</b> cards<br>
      Relics <b>${G.relics.length}</b> · Gold <b>${G.gold}</b> · Seed <b>${G.seed}</b></div>
      ${relicRow()}<button class="big-btn" id="again">🏺 New run, new seed</button></div>`;
    if (won) sfx.win();
  }
  bind();
}
function toMap() { G.screen = 'map'; G.battle = null; render(); }
function bind() {
  const on = (id, fn) => { const el = document.getElementById(id); if (el) el.onclick = fn; };
  on('start', newRun); on('back', () => { G.screen = G.map.length ? 'map' : 'title'; render(); });
  on('again', () => { G.seed = Math.floor(Math.random() * 100000); newRun(); });
  on('end-turn', endTurn);
  on('skip-reward', () => { if (G.reward.relic) gainRelic(G.reward.relic); toMap(); });
  on('rest-heal', () => { G.hp = Math.min(G.maxHp, G.hp + Math.round(G.maxHp * 0.3)); toMap(); });
  on('shop-leave', toMap);
  on('shop-heal', () => { if (G.gold >= 50 && !G.shop.healed) { G.gold -= 50; G.hp = Math.min(G.maxHp, G.hp + 20); G.shop.healed = true; render(); } else toast('Need 50 gold'); });
  on('shop-remove', () => {
    const i = G.deck.findIndex(c => ['strike','guard'].includes(c.id));
    if (G.gold >= 75 && i >= 0 && !G.shop.removed) { G.gold -= 75; G.deck.splice(i, 1); G.shop.removed = true; render(); }
    else toast('Need 75 gold and a basic card');
  });
  on('event-a', () => { G.event.a[1](); if (G.hp <= 0) { G.screen = 'dead'; render(); } else toMap(); });
  on('event-b', () => { G.event.b[1](); toMap(); });
  document.querySelectorAll('[data-node]').forEach(el => el.onclick = () => {
    const node = G.map.find(n => n.id === el.dataset.node);
    if (node && availableNodes().includes(node)) enterNode(node);
  });
  document.querySelectorAll('[data-enemy]').forEach(el => el.onclick = () => { G.battle.target = Number(el.dataset.enemy); render(); });
  document.querySelectorAll('[data-card]').forEach(el => el.onclick = () => {
    const i = Number(el.dataset.card);
    if (G.screen === 'battle') playCard(i);
    else if (G.screen === 'reward') { G.deck.push(G.reward.choices[i]); if (G.reward.relic) gainRelic(G.reward.relic); sfx.coin(); toMap(); }
    else if (G.screen === 'rest') { G.deck[i].up = true; toast(`Upgraded ${cardDef(G.deck[i]).name}+`); toMap(); }
    else if (G.screen === 'shop') {
      const item = G.shop.cards[i];
      if (!item.sold && G.gold >= item.price) { G.gold -= item.price; item.sold = true; G.deck.push({ id:item.id, up:false }); sfx.coin(); render(); }
      else toast('Not enough gold');
    }
  });
}
document.getElementById('help-btn').onclick = () => { G.screen = 'help'; render(); };
document.getElementById('sound-btn').onclick = e => { soundOn = !soundOn; setSound(soundOn); e.target.textContent = soundOn ? 'Sound on' : 'Sound off'; };
addEventListener('keydown', e => {
  if (G.screen !== 'battle') return;
  if (e.key >= '1' && e.key <= '9') playCard(Number(e.key) - 1);
  if (e.key === 'e' || e.key === 'E' || e.key === ' ') { e.preventDefault(); endTurn(); }
});
export const __game = { G, newRun, startBattle, playCard, endTurn, render, enterNode, drawCards, logLine };
if (params.get('shot')) stageShot(params.get('shot'), __game);
else render();
