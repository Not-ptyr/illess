# data.js

/* ========================================================================
   ILLESS — CATALOGS, RARITIES, BOTS & PERSISTENT SAVE STATE (data.js)
   ======================================================================== */
const RARITIES = [
  { name: 'Common',    weight: 42,   color: '#94a3b8' },
  { name: 'Uncommon',  weight: 26,   color: '#4ade80' },
  { name: 'Rare',      weight: 16,   color: '#38bdf8' },
  { name: 'Epic',      weight: 9,    color: '#c084fc' },
  { name: 'Mythical',  weight: 4.5,  color: '#f43f5e' },
  { name: 'Legendary', weight: 2.0,  color: '#fbbf24' },
  { name: 'Ancient',   weight: 0.5,  color: '#22d3ee' }
];
const PIECE_META = {
  P:      { w: '♙', b: '♟', name: 'Pawn' },
  R:      { w: '♖', b: '♜', name: 'Rook' },
  N:      { w: '♘', b: '♞', name: 'Knight' },
  B:      { w: '♗', b: '♝', name: 'Bishop' },
  Q:      { w: '♕', b: '♛', name: 'Queen' },
  K:      { w: '♔', b: '♚', name: 'King' },
  PONY:   { w: '🏇', b: '🏇', name: 'Pony' },
  TSAR:   { w: '🔩', b: '🔩', name: 'Tsar' },
  GUARD:  { w: '🤺', b: '🤺', name: 'Royal Guard' },
  AMAZON: { w: '🦄', b: '🦄', name: 'The Amazon' },
  MBOX:   { w: '🎁', b: '🎁', name: 'Mystery Box' },
  SROOK:  { w: '🗿', b: '🗿', name: 'Stone Rook' }
};
const BOX_CATALOG = {
  tsar:             { id: 'tsar',             name: 'Tsar',                     rarity: 'Common',   uses: 2, icon: '🔩', sell: 50,   desc: 'Toggle King <-> Tsar (2-tile diagonal strikes + 1-hit Iron Plating armor).' },
  summon:           { id: 'summon',           name: 'Summon',                   rarity: 'Uncommon', uses: 1, icon: '🌀', sell: 150,  desc: 'Summon ANY piece (except Pawn; Amazon unlocks T3) on your 5 rows.' },
  bomberman:        { id: 'bomberman',        name: 'Bomberman',                rarity: 'Rare',     uses: 1, icon: '💣', sell: 160,  desc: 'Plant a bomb on an enemy piece. When it captures, it explodes & kills enemies around it!' },
  minefield:        { id: 'minefield',        name: 'Minefield',                rarity: 'Rare',     uses: 1, icon: '💥', sell: 220,  desc: 'Plant 3 invisible landmines on empty squares. Any non-Royal stepping on one triggers a 3x3 blast.' },
  oh_a_dollar:      { id: 'oh_a_dollar',      name: 'O, a dollar!',             rarity: 'Rare',     uses: 1, icon: '💵', sell: 210,  desc: 'Drop 10 Gelo on an empty square. If the enemy fails to take it within 5 turns, their most valuable piece IMPLODES!' },
  get_out:          { id: 'get_out',          name: 'Get Out Of Mate Free Card',rarity: 'Epic',     uses: 1, icon: '🃏', sell: 500,  desc: 'Passive: When your King/Tsar is captured, teleports to a random empty square!' },
  mystery_box:      { id: 'mystery_box',      name: 'Mystery Box',              rarity: 'Epic',     uses: 1, icon: '🎁', sell: 250,  desc: 'Turn an allied non-Royal into a Mystery Box. When captured, transforms into any piece!' },
  confusion:        { id: 'confusion',        name: 'Confusion',                rarity: 'Epic',     uses: 1, icon: '😵‍💫', sell: 420,  desc: 'Randomizes every non-Royal piece movement rule for 3 turns — great for escaping checkmate!' },
  undo:             { id: 'undo',             name: 'Undo',                     rarity: 'Mythical', uses: 3, icon: '⏪', sell: 1500, desc: 'Rewind time back to before your previous move.' },
  necromancy:       { id: 'necromancy',       name: 'Necromancy',               rarity: 'Mythical', uses: 1, icon: '💀', sell: 950,  desc: 'Revive your strongest fallen ally onto your back 2 rows — completely immortal!' },
  lobotomy:         { id: 'lobotomy',         name: 'Lobotomy',                 rarity: 'Mythical', uses: 1, icon: '🧠', sell: 1200, desc: 'Shuffles all non-Royal pieces between both players & masks them as 🤡 until moved or captured!' },
  did_you_see_that: { id: 'did_you_see_that', name: 'Did you see that?',        rarity: 'Ancient',  uses: 1, icon: '🦴', sell: 5500, desc: 'A skeleton sprints across the screen in 0.15s, leaving the enemy too spooked to move — take 2 turns in a row!' }
};
const ENCHANT_CATALOG = [
  // PAWN
  { id: 'swap_P',         piece: 'P', name: 'Swap (Pawn)',             rarity: 'Common',    uses: 3, sell: 25,   desc: 'Swap places with any non-Royal piece adjacent to or in this Pawn’s attack squares.' },
  { id: 'check_em',       piece: 'P', name: "Check 'Em",               rarity: 'Uncommon',  uses: 2, sell: 150,  desc: 'Jump over an adjacent enemy piece onto an empty square behind it to capture.' },
  { id: 'pawncast',       piece: 'P', name: 'PawnCast',                rarity: 'Uncommon',  uses: 2, sell: 190,  desc: 'Starts a 3-hour podcast: freezes every piece in a 3x3 radius around this Pawn for 1 turn!' },
  { id: 'mitosis',        piece: 'P', name: 'Mitosis',                 rarity: 'Rare',      uses: 2, sell: 180,  desc: 'Split this Pawn into two Pawns side-by-side.' },
  { id: 'en_pass_salt',   piece: 'P', name: 'En, Pass the salt!',      rarity: 'Epic',      uses: 3, sell: 250,  desc: 'Capture any adjacent non-Royal enemy piece at any moment.' },
  { id: 'kamikaze',       piece: 'P', name: 'Kamikaze',                rarity: 'Epic',      uses: 1, sell: 320,  desc: 'Detonate this Pawn in a 3x3 explosion, wiping out all non-Royal pieces around it.' },
  { id: 'main_character', piece: 'P', name: 'Main Character Syndrome', rarity: 'Mythical',  uses: 1, sell: 1100, desc: 'Protagonist Aura: Grants a 2nd-life knockback shield and promotes 2 rows early into a Queen!' },

  // ROOK
  { id: 'swap_R',         piece: 'R', name: 'Swap (Rook)',             rarity: 'Uncommon',  uses: 3, sell: 65,   desc: 'Swap places with any non-Royal piece adjacent to or along this Rook’s attack lines.' },
  { id: 'pon_session',    piece: 'R', name: 'Pon-session',             rarity: 'Rare',      uses: 1, sell: 100,  desc: 'For 3 turns, jump over pieces like a Pony; jumping 2+ destroys jumped enemies.' },
  { id: 'castle_castle',  piece: 'R', name: 'Castle, Castle, Castle',  rarity: 'Epic',      uses: 1, sell: 250,  desc: 'Swap positions with your King/Tsar at any time, anywhere on the board.' },
  { id: 'berlin_wall',    piece: 'R', name: 'Berlin Wall',             rarity: 'Mythical',  uses: 1, sell: 650,  desc: 'Sacrifice this Rook to spawn 2 Stone Rooks beside it that charge forward, crushing non-Royals and knocking Royals aside.' },

  // KNIGHT
  { id: 'pony_enc',       piece: 'N', name: 'Pony',                    rarity: 'Common',    uses: 0, sell: 100,  passive: true, desc: 'Passive: Moves infinitely sideways & up to 3 tiles strictly upwards, jumping freely & trampling 2+ enemies.' },
  { id: 'swap_N',         piece: 'N', name: 'Swap (Knight)',           rarity: 'Common',    uses: 3, sell: 25,   desc: 'Swap places with any non-Royal piece adjacent to or on this Knight’s jump targets.' },
  { id: 'duplicate',      piece: 'N', name: 'Duplicate',               rarity: 'Uncommon',  uses: 2, sell: 450,  desc: 'Spawn a defending Knight/Pony on an adjacent square (max 2 Duplicates per turn).' },
  { id: 'race_horse',     piece: 'N', name: 'Race Horse',              rarity: 'Rare',      uses: 3, sell: 300,  desc: 'Make two normal Knight L-jumps in a single turn (Turn 3+).' },
  { id: 'stomp',          piece: 'N', name: 'Stomp',                   rarity: 'Epic',      uses: 4, sell: 250,  desc: 'After landing, throws all pieces in a 3x3 radius back 1 square.' },
  { id: 'genghis',        piece: 'N', name: 'Genghis K. Night',        rarity: 'Mythical',  uses: 2, sell: 850,  desc: 'Spawns up to 3 allied Knights horizontally (or vertically if blocked).' },
  { id: 'sandevistan',    piece: 'N', name: 'Sandevistan',             rarity: 'Legendary', uses: 3, sell: 6000, desc: 'King+1 movement (up to 9 steps or 2 captures, cannot kill Royals) with neon afterimages. 3 uses = Chaffia-style cyberpsychosis!' },
  { id: 'amazon_enc',     piece: 'N', name: 'The Amazon',              rarity: 'Ancient',   uses: 1, sell: 6500, desc: 'Transforms Knight permanently into The Amazon (Queen + Knight + jumps over pieces).' },

  // BISHOP
  { id: 'knight_pos',     piece: 'B', name: 'Knight Possession',       rarity: 'Uncommon',  uses: 3, sell: 300,  desc: 'Gains Knight L-jumps in addition to diagonal movement for 3 turns.' },
  { id: 'swap_B',         piece: 'B', name: 'Swap (Bishop)',           rarity: 'Uncommon',  uses: 3, sell: 60,   desc: 'Swap places with any non-Royal piece adjacent to or along this Bishop’s diagonals.' },
  { id: 'flamboyant',     piece: 'B', name: 'Flamboyant',              rarity: 'Rare',      uses: 2, sell: 900,  desc: 'Gains Rook movement (becomes a Queen) for 2 turns.' },
  { id: 'fow',            piece: 'B', name: 'FOW (Fog of War)',        rarity: 'Mythical',  uses: 0, sell: 150,  passive: true, desc: 'Passive: Pitch-black fog shrouds enemy vision unless their Queen is alive.' },
  { id: 'blessing',       piece: 'B', name: 'Blessing',                rarity: 'Legendary', uses: 3, sell: 1500, desc: 'Ally: 2nd life knockback shield. Enemy (Turn 5+, non-Q/B): 3D Sky Beam obliteration!' },
  { id: 'infinite_void',  piece: 'B', name: 'Domain Expansion: Infinite Void', rarity: 'Ancient', uses: 1, sell: 5800, desc: 'Unleashes overwhelming diagonal aura, erasing every enemy non-Royal standing on this Bishop’s X-diagonals!' },

  // QUEEN
  { id: 'gaslight',       piece: 'Q', name: 'Gaslight',                rarity: 'Uncommon',  uses: 2, sell: 380,  desc: 'Disguise Queen as a Pawn; grants a 2nd-life decoy that deflects the first attack & knocks the attacker back.' },
  { id: 'swap_Q',         piece: 'Q', name: 'Swap (Queen)',            rarity: 'Rare',      uses: 3, sell: 100,  desc: 'Swap places with any non-Royal piece adjacent to or along this Queen’s attack rays.' },
  { id: 'rugpull',        piece: 'Q', name: 'Rugpull',                 rarity: 'Epic',      uses: 2, sell: 150,  desc: 'Wipes out every non-Royal in a 3x3 radius and disappears in a cloud of smoke, reappearing next to your Royal!' },
  { id: 'yandere',        piece: 'Q', name: 'Yandere',                 rarity: 'Mythical',  uses: 1, sell: 1100, desc: 'While your Royal is in CHECK, Queen teleports onto the attacking non-Royal piece and destroys it.' },
  { id: 'chaffia',        piece: 'Q', name: 'Chaffia',                 rarity: 'Legendary', uses: 1, sell: 600,  desc: '8:35 PM: Split personality rampage! Slaughters EVERYTHING (even your own King) along a random ray.' },

  // KING
  { id: 'bodyguard',      piece: 'K', name: 'Bodyguard Protocol',      rarity: 'Common',    uses: 0, sell: 140,  passive: true, desc: 'Passive: Allied Pawns directly touching your King/Tsar cannot be captured or blasted.' },
  { id: 'swap_K',         piece: 'K', name: 'Swap (King)',             rarity: 'Rare',      uses: 3, sell: 10,   desc: 'Swap places with any adjacent non-Royal piece.' },
  { id: 'anderiu_teyet',  piece: 'K', name: 'Anderiu Teyet',           rarity: 'Epic',      uses: 1, sell: 420,  desc: 'Larps so hard he unleashes a GREEN STINKY AURA, instantly killing every enemy non-Royal around him!' },
  { id: 'tidal_wave',     piece: 'K', name: 'Domain Expansion: Tidal Wave', rarity: 'Legendary', uses: 1, sell: 1400, desc: 'Plunges the arena into darkness and unleashes a massive circular tsunami: kills enemies <= 2 pts and blasts all others back!' },
  { id: 'aura_walk',      piece: 'K', name: '+10,000 Aura Walk',       rarity: 'Ancient',   uses: 1, sell: 6200, desc: 'Dramatic vignette: King marches up to 3 tiles forward, intimidating all adjacent non-Royal enemies into self-destructing!' }
];
const BOTS = {
  easer:  { name: 'Easer',  elo: 190,  minGelo: 5,   maxGelo: 50,  maxRarityIdx: 1, abilChance: 0.30 },
  norem:  { name: 'Norem',  elo: 450,  minGelo: 100, maxGelo: 250, maxRarityIdx: 3, abilChance: 0.55 },
  harrid: { name: 'Harrid', elo: 1000, minGelo: 350, maxGelo: 500, maxRarityIdx: 6, abilChance: 0.82 }
};
const DEFAULT_SAVE = {
  elo: 200,
  gelo: 250,
  uiMode: 'auto',
  boxSlots: 2,
  ownedBox: { tsar: 1 },
  equippedBox: ['tsar'],
  pityBox: 0,
  pityEnchant: 0,
  pieceSlots: { P: 2, R: 2, N: 2, B: 2, Q: 2, K: 2 },
  ownedEnchants: {},
  equippedEnchants: { P: [], R: [], N: [], B: [], Q: [], K: [] }
};
let save = JSON.parse(localStorage.getItem('illess_save_v5') || 'null') || structuredClone(DEFAULT_SAVE);if (typeof save.elo !== 'number') save.elo = 200;if (typeof save.uiMode !== 'string') save.uiMode = 'auto';if (typeof save.pityBox !== 'number') save.pityBox = 0;if (typeof save.pityEnchant !== 'number') save.pityEnchant = 0;
function detectIsMobileDevice() {
  return window.innerWidth <= 820 || (window.matchMedia && window.matchMedia('(pointer: coarse)').matches && window.innerWidth <= 1024);
}
function applyUiMode() {
  const mode = save.uiMode || 'auto';
  const useMobile = mode === 'mobile' || (mode === 'auto' && detectIsMobileDevice());
  document.body.classList.toggle('ui-mobile', useMobile);
  document.body.classList.toggle('ui-pc', !useMobile);
  const btn = document.getElementById('ui-mode-btn');
  if (btn) btn.textContent = mode === 'auto' ? '🖥️ UI: Auto' : mode === 'mobile' ? '📱 UI: Mobile' : '🖥️ UI: PC';
}
function cycleUiMode() {
  save.uiMode = save.uiMode === 'auto' ? 'mobile' : save.uiMode === 'mobile' ? 'pc' : 'auto';
  applyUiMode();
  commitSave();
}

window.addEventListener('resize', () => {
  if (save.uiMode === 'auto') applyUiMode();
});
function switchMobileHudTab(pane) {
  ['abils', 'bots', 'feed'].forEach(k => {
    document.getElementById(`mhud-btn-${k}`).classList.toggle('active-tab', k === pane);
    document.getElementById(`mpane-${k}`).classList.toggle('m-active', k === pane);
  });
}
function switchMobileSubCard(group, cardKey) {
  ['box', 'ench'].forEach(k => {
    document.getElementById(`m${group}-tab-${k}`).classList.toggle('active-tab', k === cardKey);
    document.getElementById(`${group}-card-${k}`).classList.toggle('m-card-active', k === cardKey);
  });
}
function commitSave() {
  localStorage.setItem('illess_save_v5', JSON.stringify(save));
  document.getElementById('elo-count').textContent = save.elo;
  document.getElementById('gelo-count').textContent = save.gelo;
  const bp = document.getElementById('box-pity-info');
  const ep = document.getElementById('ench-pity-info');
  if (bp) bp.innerHTML = save.pityBox >= 2
    ? `✨ <strong>BOX PITY READY!</strong> Next roll guarantees Uncommon+ & prioritizes unowned!`
    : `🛡️ Box Pity: <strong>${save.pityBox}/2</strong> Commons (blocks 3x Tsar streaks)`;
  if (ep) ep.innerHTML = save.pityEnchant >= 3
    ? `✨ <strong>ENCHANT PITY READY!</strong> Next roll guarantees Rare+ & prioritizes unowned!`
    : `🛡️ Enchant Pity: <strong>${save.pityEnchant}/3</strong> Commons`;
}


