# data.js

/* ========================================================================
   ILLESS — CATALOGS, RARITIES, UI HELPERS & SAVE STATE (data.js)
   ======================================================================== */
const RARITIES = [
  { name: 'Common',    weight: 42, color: '#94a3b8' },
  { name: 'Uncommon',  weight: 26, color: '#4ade80' },
  { name: 'Rare',      weight: 16, color: '#38bdf8' },
  { name: 'Epic',      weight: 9,  color: '#c084fc' },
  { name: 'Mythical',  weight: 4.5,color: '#f43f5e' },
  { name: 'Legendary', weight: 2,  color: '#fbbf24' },
  { name: 'Ancient',   weight: 0.5,color: '#22d3ee' }
];
const PIECE_META = {
  P:      { name: 'Pawn',        w: '♙', b: '♟' },
  R:      { name: 'Rook',        w: '♖', b: '♜' },
  N:      { name: 'Knight',      w: '♘', b: '♞' },
  B:      { name: 'Bishop',      w: '♗', b: '♝' },
  Q:      { name: 'Queen',       w: '♕', b: '♛' },
  K:      { name: 'King',        w: '♔', b: '♚' },
  PONY:   { name: 'Pony',        w: '🏇', b: '🏇' },
  TSAR:   { name: 'Tsar',        w: '🔩', b: '🔩' },
  GUARD:  { name: 'Royal Guard', w: '🤺', b: '🤺' },
  AMAZON: { name: 'The Amazon',  w: '🦄', b: '🦄' },
  MBOX:   { name: 'Mystery Box', w: '🎁', b: '🎁' },
  SROOK:  { name: 'Stone Rook',  w: '🗿', b: '🗿' }
};
const BOX_CATALOG = {
  tsar:             { id: 'tsar',             name: 'Tsar',                     rarity: 'Common',   uses: 2, sell: 50,   icon: '🔩', desc: 'Toggle King <-> Tsar (+1 Iron Plating armor; 2-tile diagonal capture).' },
  summon:           { id: 'summon',           name: 'Summon',                   rarity: 'Uncommon', uses: 1, sell: 150,  icon: '🌀', desc: 'Spawn any piece (excl. Pawn; Amazon unlocks T3) on your 5 rows.' },
  bomberman:        { id: 'bomberman',        name: 'Bomberman',                rarity: 'Rare',     uses: 1, sell: 160,  icon: '💣', desc: 'Plant a bomb on an enemy piece. When it captures, it explodes (sparing your pieces).' },
  minefield:        { id: 'minefield',        name: 'Minefield',                rarity: 'Rare',     uses: 1, sell: 220,  icon: '💥', desc: 'Plant 3 invisible landmines on empty squares. Stepping on one triggers a 3x3 non-Royal blast.' },
  oh_a_dollar:      { id: 'oh_a_dollar',      name: 'O, a dollar!',             rarity: 'Rare',     uses: 1, sell: 240,  icon: '💵', desc: 'Drop 10 Gelo on an empty square. If enemy does not claim it within 5 turns, their highest-value piece IMPLODES.' },
  get_out:          { id: 'get_out',          name: 'Get Out Of Mate Free Card',rarity: 'Epic',     uses: 1, sell: 500,  icon: '🃏', desc: 'Auto-triggers when Royal is captured, teleporting them to another square.' },
  mystery_box:      { id: 'mystery_box',      name: 'Mystery Box',              rarity: 'Epic',     uses: 1, sell: 250,  icon: '🎁', desc: 'Turn a friendly piece into a Mystery Box (King move). When captured, transforms into any piece!' },
  confusion:        { id: 'confusion',        name: 'Confusion',                rarity: 'Epic',     uses: 1, sell: 420,  icon: '😵‍💫', desc: 'For 3 turns, every non-Royal piece moves with randomized movement rules each turn.' },
  undo:             { id: 'undo',             name: 'Undo',                     rarity: 'Mythical', uses: 3, sell: 1500, icon: '⏪', desc: 'Rewind time back 1 turn to make a better move.' },
  necromancy:       { id: 'necromancy',       name: 'Necromancy',               rarity: 'Mythical', uses: 1, sell: 950,  icon: '💀', desc: 'Revive your highest-value fallen ally onto your back 2 rows (permanent — even summoned Amazons stay!).' },
  lobotomy:         { id: 'lobotomy',         name: 'Lobotomy',                 rarity: 'Mythical', uses: 1, sell: 1200, icon: '🧠', desc: 'Shuffles all non-Royal pieces between both players and hides them under 🤡 until moved or captured!' },
  did_you_see_that: { id: 'did_you_see_that', name: 'Did you see that?',        rarity: 'Ancient',  uses: 1, sell: 5500, icon: '🦴', desc: 'A skeleton sprints across the screen in 0.15s — enemy is so spooked you get 2 turns in a row!' }
};
const ENCHANT_CATALOG = [
  // PAWN
  { id: 'swap_p',         piece: 'P', name: 'Swap (Pawn)',             rarity: 'Common',    uses: 3, sell: 25,   desc: 'Swap places with any non-Royal piece adjacent to or in attack range.' },
  { id: 'check_em',       piece: 'P', name: "Check 'Em",               rarity: 'Uncommon',  uses: 2, sell: 150,  desc: 'Checkers-style jump capture over an adjacent enemy piece.' },
  { id: 'pawncast',       piece: 'P', name: 'PawnCast',                rarity: 'Uncommon',  uses: 2, sell: 190,  desc: 'Starts a 3-hour podcast, freezing every piece in a 3x3 radius around it for 1 turn.' },
  { id: 'mitosis',        piece: 'P', name: 'Mitosis',                 rarity: 'Rare',      uses: 2, sell: 180,  desc: 'Split this Pawn into two Pawns side-by-side.' },
  { id: 'en_pass_salt',   piece: 'P', name: 'En, Pass the salt!',      rarity: 'Epic',      uses: 3, sell: 250,  desc: 'Perform en passant at any moment against any adjacent enemy piece.' },
  { id: 'kamikaze',       piece: 'P', name: 'Kamikaze',                rarity: 'Epic',      uses: 1, sell: 320,  desc: 'Detonate this Pawn in a 3x3 explosion, wiping out all non-Royals around it.' },
  { id: 'main_character', piece: 'P', name: 'Main Character Syndrome', rarity: 'Legendary', uses: 1, sell: 1100, desc: 'Gains a 2nd-life shield AND promotes to a Queen 2 rows early!' },

  // ROOK
  { id: 'swap_r',        piece: 'R', name: 'Swap (Rook)',          rarity: 'Uncommon', uses: 3, sell: 65,  desc: 'Swap places with any non-Royal piece adjacent to or in Rook attack range.' },
  { id: 'pon_session',   piece: 'R', name: 'Pon-session',          rarity: 'Rare',     uses: 1, sell: 100, desc: 'Gain Pony jumping (trample 2+ jumped enemies) while moving like a Rook for 3 turns.' },
  { id: 'castle_castle', piece: 'R', name: 'Castle, Castle, Castle',rarity: 'Epic',    uses: 1, sell: 250, desc: 'Castle with your King/Tsar at any moment, horizontally or vertically.' },
  { id: 'berlin_wall',   piece: 'R', name: 'Berlin Wall',          rarity: 'Mythical', uses: 1, sell: 650, desc: 'Sacrifices this Rook to launch 2 Stone Rooks forward, crushing non-Royals & knocking Royals aside!' },

  // KNIGHT
  { id: 'pony_enc',    piece: 'N', name: 'Pony',             rarity: 'Common',    uses: 0, sell: 100,  passive: true, desc: 'Passive: Knight becomes a Pony (infinite sideways + 3 tiles up; jumps pieces; tramples 2+).' },
  { id: 'swap_n',      piece: 'N', name: 'Swap (Knight)',    rarity: 'Common',    uses: 3, sell: 25,   desc: 'Swap places with any non-Royal piece adjacent to or in Knight attack range.' },
  { id: 'duplicate',   piece: 'N', name: 'Duplicate',        rarity: 'Uncommon',  uses: 2, sell: 450,  desc: 'Spawn a defending Knight/Pony beside this piece (max 2 Duplicates per turn).' },
  { id: 'race_horse',  piece: 'N', name: 'Race Horse',       rarity: 'Rare',      uses: 3, sell: 300,  desc: 'Make two normal Knight L-jumps in a single turn (Turn 3+).' },
  { id: 'stomp',       piece: 'N', name: 'Stomp',            rarity: 'Epic',      uses: 4, sell: 250,  desc: 'Upon landing, throw every piece in a 3x3 radius back 1 square.' },
  { id: 'genghis',     piece: 'N', name: 'Genghis K. Night', rarity: 'Mythical',  uses: 2, sell: 850,  desc: 'Spawn up to 3 allied Knights horizontally (or vertically if blocked).' },
  { id: 'sandevistan', piece: 'N', name: 'Sandevistan',      rarity: 'Legendary', uses: 3, sell: 6000, desc: 'King+1 move, 2 captures (no Royals) or 9 steps with neon trails. 3rd use on 1 Knight triggers Chaffia cyberpsychosis!' },
  { id: 'amazon_enc',  piece: 'N', name: 'The Amazon',       rarity: 'Ancient',   uses: 1, sell: 6500, desc: 'Transform a Knight into The Amazon (Queen + Knight + jumps over pieces).' },

  // BISHOP
  { id: 'knight_pos',    piece: 'B', name: 'Knight Possession',             rarity: 'Uncommon',  uses: 3, sell: 300,  desc: 'Jump over pieces like a Knight for 3 turns.' },
  { id: 'swap_b',        piece: 'B', name: 'Swap (Bishop)',                 rarity: 'Uncommon',  uses: 3, sell: 60,   desc: 'Swap places with any non-Royal piece adjacent to or in Bishop attack range.' },
  { id: 'flamboyant',    piece: 'B', name: 'Flamboyant',                    rarity: 'Rare',      uses: 2, sell: 900,  desc: 'Gain Rook movement (becoming a Queen) for 2 turns.' },
  { id: 'fow',           piece: 'B', name: 'FOW (Fog of War)',              rarity: 'Mythical',  uses: 0, sell: 150,  passive: true, desc: 'Passive: Enemy vision is shrouded in pitch darkness unless they keep a Queen alive.' },
  { id: 'blessing',      piece: 'B', name: 'Blessing',                      rarity: 'Legendary', uses: 3, sell: 1500, desc: 'Ally: 2nd-life shield + knockback. Enemy (Turn 5+, non-Q/B): 3D Sky Beam instant kill!' },
  { id: 'infinite_void', piece: 'B', name: 'Domain Expansion: Infinite Void',rarity: 'Ancient',  uses: 1, sell: 5000, desc: 'Unleashes diagonal void slashes, erasing every non-Royal enemy along both diagonals!' },

  // QUEEN
  { id: 'gaslight', piece: 'Q', name: 'Gaslight',     rarity: 'Uncommon',  uses: 2, sell: 380, desc: 'Disguises Queen as a Pawn with a 2nd-life decoy that deflects the first capture & knocks the attacker back.' },
  { id: 'swap_q',   piece: 'Q', name: 'Swap (Queen)', rarity: 'Rare',      uses: 3, sell: 100, desc: 'Swap places with any non-Royal piece adjacent to or in Queen attack range.' },
  { id: 'rugpull',  piece: 'Q', name: 'Rugpull',      rarity: 'Epic',      uses: 2, sell: 150, desc: 'Wipes out everyone in a 3x3 radius (non-Royals) and vanishes in smoke, reappearing next to your Royal.' },
  { id: 'yandere',  piece: 'Q', name: 'Yandere',      rarity: 'Mythical',  uses: 1, sell: 1100,desc: 'While your Royal is in check, teleports onto the attacking non-Royal piece and destroys it.' },
  { id: 'chaffia',  piece: 'Q', name: 'Chaffia',      rarity: 'Legendary', uses: 1, sell: 600, desc: '8:35 PM Split-Personality Rampage: dashes randomly, slaughtering ANYTHING in its path!' },

  // KING
  { id: 'bodyguard',    piece: 'K', name: 'Bodyguard Protocol',          rarity: 'Common',    uses: 0, sell: 140,  passive: true, desc: 'Passive: Allied Pawns directly touching your King/Tsar cannot be captured or blasted.' },
  { id: 'swap_k',       piece: 'K', name: 'Swap (King)',                 rarity: 'Rare',      uses: 3, sell: 10,   desc: 'Swap places with any non-Royal piece adjacent to your King.' },
  { id: 'anderiu_teyet',piece: 'K', name: 'Anderiu Teyet',               rarity: 'Epic',      uses: 1, sell: 480,  desc: 'Larps so hard he creates a GREEN STINKY AURA, instantly killing all surrounding non-Royal enemies.' },
  { id: 'tidal_wave',   piece: 'K', name: 'Domain Expansion: Tidal Wave',rarity: 'Legendary', uses: 1, sell: 1400, desc: 'Plunges the screen into darkness & blasts a tsunami from the King: drowns enemies <= 2 pts and pushes all others away.' },
  { id: 'aura_walk',    piece: 'K', name: '+10,000 Aura Walk',           rarity: 'Ancient',   uses: 1, sell: 5200, desc: 'King walks up to 3 tiles forward unbothered, forcing adjacent non-Royal enemies to self-destruct!' }
];
const BOTS = {
  easer:  { name: 'Easer',  elo: 190,  minGelo: 5,   maxGelo: 50,  maxRarityIdx: 1, abilChance: 0.30 },
  norem:  { name: 'Norem',  elo: 450,  minGelo: 100, maxGelo: 250, maxRarityIdx: 3, abilChance: 0.55 },
  harrid: { name: 'Harrid', elo: 1000, minGelo: 350, maxGelo: 500, maxRarityIdx: 6, abilChance: 0.82 }
};
/* ========================================================================
   SAVE DATA & UI MODE HELPERS
   ======================================================================== */const DEFAULT_SAVE = {
  elo: 200,
  gelo: 250,
  uiMode: 'auto',
  pityBox: 0,
  pityEnchant: 0,
  boxSlots: 2,
  ownedBox: { tsar: 1 },
  equippedBox: ['tsar'],
  pieceSlots: { P: 2, R: 2, N: 2, B: 2, Q: 2, K: 2 },
  ownedEnchants: {},
  equippedEnchants: { P: [], R: [], N: [], B: [], Q: [], K: [] }
};
let save = loadSave();
function loadSave() {
  try {
    const raw = JSON.parse(localStorage.getItem('illess_save_v5'));
    if (!raw) return structuredClone(DEFAULT_SAVE);
    return {
      ...structuredClone(DEFAULT_SAVE),
      ...raw,
      pieceSlots: { ...DEFAULT_SAVE.pieceSlots, ...(raw.pieceSlots || {}) },
      equippedEnchants: { ...DEFAULT_SAVE.equippedEnchants, ...(raw.equippedEnchants || {}) }
    };
  } catch {
    return structuredClone(DEFAULT_SAVE);
  }
}
function commitSave() {
  localStorage.setItem('illess_save_v5', JSON.stringify(save));
  document.getElementById('elo-count').textContent = save.elo;
  document.getElementById('gelo-count').textContent = save.gelo;
  updatePityUI();
}
function updatePityUI() {
  const bEl = document.getElementById('box-pity-info');
  const eEl = document.getElementById('ench-pity-info');
  if (bEl) bEl.innerHTML = save.pityBox >= 2
    ? `✨ <strong>PITY ACTIVE!</strong> Next Box roll guarantees <strong>Uncommon+ (No Tsar)</strong>!`
    : `🛡️ Bad-Luck Pity: <strong>${save.pityBox}/2</strong> Common pulls (Guarantees Uncommon+ at 2)`;
  if (eEl) eEl.innerHTML = save.pityEnchant >= 3
    ? `✨ <strong>PITY ACTIVE!</strong> Next Tome roll guarantees <strong>Rare+</strong>!`
    : `🛡️ Bad-Luck Pity: <strong>${save.pityEnchant}/3</strong> Common pulls (Guarantees Rare+ at 3)`;
}
function applyUiMode() {
  const mode = save.uiMode || 'auto';
  const isMobile = mode === 'mobile' || (mode === 'auto' && window.innerWidth <= 820);
  document.body.classList.toggle('ui-mobile', isMobile);
  document.body.classList.toggle('ui-pc', !isMobile);
  const btn = document.getElementById('ui-mode-btn');
  if (btn) btn.textContent = mode === 'auto' ? (isMobile ? '📱 UI: Auto' : '🖥️ UI: Auto') : (mode === 'mobile' ? '📱 UI: Mobile' : '🖥️ UI: PC');
}
function cycleUiMode() {
  const order = ['auto', 'mobile', 'pc'];
  save.uiMode = order[(order.indexOf(save.uiMode || 'auto') + 1) % order.length];
  commitSave();
  applyUiMode();
}
function switchMobileHudTab(tab) {
  ['abils', 'bots', 'feed'].forEach(t => {
    document.getElementById(`mhud-btn-${t}`)?.classList.toggle('active-tab', t === tab);
    document.getElementById(`mpane-${t}`)?.classList.toggle('m-active', t === tab);
  });
}
function switchMobileSubCard(view, card) {
  const prefix = view === 'inv' ? 'minv' : 'mshop';
  const cardPrefix = view === 'inv' ? 'inv-card' : 'shop-card';
  ['box', 'ench'].forEach(k => {
    document.getElementById(`${prefix}-tab-${k}`)?.classList.toggle('active-tab', k === card);
    document.getElementById(`${cardPrefix}-${k}`)?.classList.toggle('m-card-active', k === card);
  });
}

window.addEventListener('resize', () => {
  if ((save.uiMode || 'auto') === 'auto') applyUiMode();
});


