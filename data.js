/* ========================================================================
   ILLESS — DATA CATALOGS, RARITIES, UI HELPERS & SAVE STATE (data.js)
   ======================================================================== */

const RARITIES = [
  { name: 'Common',    weight: 42,   color: '#94a3b8' },
  { name: 'Uncommon',  weight: 26,   color: '#4ade80' },
  { name: 'Rare',      weight: 16,   color: '#38bdf8' },
  { name: 'Epic',      weight: 9,    color: '#c084fc' },
  { name: 'Mythical',  weight: 4.5,  color: '#f43f5e' },
  { name: 'Legendary', weight: 2,    color: '#fbbf24' },
  { name: 'Ancient',   weight: 0.5,  color: '#22d3ee' }
];

const BOTS = {
  easer:  { name: 'Easer',  elo: 190,  minGelo: 5,   maxGelo: 50,  maxRarityIdx: 1, abilChance: 0.28 },
  norem:  { name: 'Norem',  elo: 450,  minGelo: 100, maxGelo: 250, maxRarityIdx: 3, abilChance: 0.52 },
  harrid: { name: 'Harrid', elo: 1000, minGelo: 350, maxGelo: 500, maxRarityIdx: 6, abilChance: 0.78 }
};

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
  WAVE:   { name: 'Tidal Wave',  w: '🌊', b: '🌊' },
  SROOK:  { name: 'Stone Rook',  w: '🗿', b: '🗿' }
};

const BOX_CATALOG = {
  tsar:        { id: 'tsar',        name: 'Tsar',                     rarity: 'Common',   uses: 2, icon: '🔩', sell: 50,   desc: 'Toggle your King into a Tsar (2-tile diagonal strikes + 1-hit Iron Plating armor) or back.' },
  summon:      { id: 'summon',      name: 'Summon',                   rarity: 'Uncommon', uses: 1, icon: '🌀', sell: 150,  desc: 'Summon ANY piece (except Pawn), including modded pieces, on your 5 rows.' },
  bomberman:   { id: 'bomberman',   name: 'Bomberman',                rarity: 'Rare',     uses: 1, icon: '💣', sell: 160,  desc: 'Plant a bomb on an enemy piece. When it captures, it explodes & kills surrounding enemies!' },
  minefield:   { id: 'minefield',   name: 'Minefield',                rarity: 'Rare',     uses: 1, icon: '💥', sell: 280,  desc: 'Hide 3 invisible landmines on empty squares. Anyone stepping on one blows up in a 3x3 blast!' },
  get_out:     { id: 'get_out',     name: 'Get Out Of Mate Free Card',rarity: 'Epic',     uses: 1, icon: '🃏', sell: 500,  desc: 'Auto-triggers when your Royal would be captured, teleporting them to a random empty square.' },
  mystery_box: { id: 'mystery_box', name: 'Mystery Box',              rarity: 'Epic',     uses: 1, icon: '🎁', sell: 250,  desc: 'Turn an allied piece into a Mystery Box (King moves). When captured, becomes any piece!' },
  confusion:   { id: 'confusion',   name: 'Confusion',                rarity: 'Epic',     uses: 1, icon: '😵‍💫', sell: 420,  desc: 'Randomizes every piece\'s movement rules for 3 turns—can save you from checkmate!' },
  undo:        { id: 'undo',        name: 'Undo',                     rarity: 'Mythical', uses: 3, icon: '⏪', sell: 1500, desc: 'Rewind time back 1 full turn so you can make a better move.' },
  necromancy:  { id: 'necromancy',  name: 'Necromancy',               rarity: 'Mythical', uses: 1, icon: '💀', sell: 1800, desc: 'Revive your strongest fallen ally (even a Summoned Amazon, now permanent!) onto your back 2 rows.' }
};

const ENCHANT_CATALOG = [
  // PAWN
  { id: 'swap_P',       piece: 'P', name: 'Swap (Pawn)',            rarity: 'Common',    uses: 3, sell: 25,   desc: 'Swap places with any non-Royal piece adjacent to or in your Pawn\'s attack range.' },
  { id: 'check_em',     piece: 'P', name: "Check 'Em",              rarity: 'Uncommon',  uses: 2, sell: 150,  desc: 'Jump over an adjacent enemy piece (checkers-style) to capture it.' },
  { id: 'mitosis',      piece: 'P', name: 'Mitosis',                rarity: 'Rare',      uses: 2, sell: 200,  desc: 'Split a Pawn into two identical Pawns side-by-side.' },
  { id: 'en_pass_salt', piece: 'P', name: 'En, Pass the salt!',     rarity: 'Epic',      uses: 3, sell: 250,  desc: 'Perform an instant en-passant strike on any adjacent enemy piece at any time.' },
  { id: 'kamikaze',     piece: 'P', name: 'Kamikaze',               rarity: 'Epic',      uses: 1, sell: 380,  desc: 'Detonate this Pawn in a 3x3 blast, wiping out all non-Royal pieces around it!' },
  // ROOK
  { id: 'swap_R',       piece: 'R', name: 'Swap (Rook)',            rarity: 'Uncommon',  uses: 3, sell: 65,   desc: 'Swap places with any non-Royal piece adjacent to or in your Rook\'s attack range.' },
  { id: 'pon_session',  piece: 'R', name: 'Pon-session',            rarity: 'Rare',      uses: 1, sell: 100,  desc: 'Gain Pony jumping & enemy-trampling for 3 turns while keeping full Rook movement.' },
  { id: 'castle_castle',piece: 'R', name: 'Castle, Castle, Castle', rarity: 'Epic',      uses: 1, sell: 250,  desc: 'Immediately swap positions with your King/Tsar from anywhere on the board!' },
  { id: 'berlin_wall',  piece: 'R', name: 'Berlin Wall',            rarity: 'Mythical',  uses: 1, sell: 1100, desc: 'Sacrifice this Rook to spawn 2 Stone Rooks (🗿) beside it that rocket forward, crushing everything except Royals!' },
  // KNIGHT
  { id: 'pony_enc',     piece: 'N', name: 'Pony',                   rarity: 'Common',    uses: 0, sell: 100,  passive: true, desc: 'Passive: Knights become Ponies (move infinitely sideways, up to 3 tiles upwards, jump over pieces & trample 2+ enemies).' },
  { id: 'swap_N',       piece: 'N', name: 'Swap (Knight)',          rarity: 'Common',    uses: 3, sell: 25,   desc: 'Swap places with any non-Royal piece adjacent to or in your Knight\'s attack range.' },
  { id: 'duplicate',    piece: 'N', name: 'Duplicate',              rarity: 'Uncommon',  uses: 2, sell: 450,  desc: 'Spawn an allied Knight/Pony on an adjacent square to defend each other (max 2 duplicates/turn).' },
  { id: 'race_horse',   piece: 'N', name: 'Race Horse',             rarity: 'Rare',      uses: 3, sell: 300,  desc: 'Make two consecutive normal Knight L-jumps in a single turn (Turn 3+).' },
  { id: 'stomp',        piece: 'N', name: 'Stomp',                  rarity: 'Epic',      uses: 4, sell: 250,  desc: 'Upon landing, throw all surrounding pieces in a 3x3 radius back 1 square.' },
  { id: 'genghis',      piece: 'N', name: 'Genghis K. Night',       rarity: 'Mythical',  uses: 2, sell: 850,  desc: 'Spawn up to 3 allied Knights horizontally (or vertically if blocked).' },
  { id: 'sandevistan',  piece: 'N', name: 'Sandevistan',            rarity: 'Legendary', uses: 3, sell: 6000, desc: '2-tile King aura + jump, 9 steps or 2 captures with neon trails. 3rd use on same Knight = death.' },
  { id: 'amazon_enc',   piece: 'N', name: 'The Amazon',             rarity: 'Ancient',   uses: 1, sell: 6500, desc: 'Transform a Knight into The Amazon (Queen + Knight + jumps over pieces to free squares).' },
  // BISHOP
  { id: 'knight_pos',   piece: 'B', name: 'Knight Possession',      rarity: 'Uncommon',  uses: 3, sell: 300,  desc: 'Channel inner Knight: gain Knight jumps on top of Bishop moves for 3 turns.' },
  { id: 'swap_B',       piece: 'B', name: 'Swap (Bishop)',          rarity: 'Uncommon',  uses: 3, sell: 60,   desc: 'Swap places with any non-Royal piece adjacent to or in your Bishop\'s attack range.' },
  { id: 'flamboyant',   piece: 'B', name: 'Flamboyant',             rarity: 'Rare',      uses: 2, sell: 900,  desc: 'Gain Rook movement for 2 turns, effectively becoming a full Queen!' },
  { id: 'fow',          piece: 'B', name: 'FOW',                    rarity: 'Mythical',  uses: 0, sell: 150,  passive: true, desc: 'Passive: Shrouds the board in pitch-black darkness for your opponent while their Queen is dead.' },
  { id: 'blessing',     piece: 'B', name: 'Blessing',               rarity: 'Legendary', uses: 3, sell: 1500, desc: 'Grant 2nd-life knockback shield to an ally, OR smite an enemy (Turn 5+, non-Q/B) with a 3D sky beam!' },
  // QUEEN
  { id: 'gaslight',     piece: 'Q', name: 'Gaslight',               rarity: 'Uncommon',  uses: 2, sell: 550,  desc: 'Disguise Queen as a Pawn & grant a 2nd-life decoy shield! If captured, she sheds the disguise & knocks the attacker back.' },
  { id: 'swap_Q',       piece: 'Q', name: 'Swap (Queen)',           rarity: 'Rare',      uses: 3, sell: 100,  desc: 'Swap places with any non-Royal piece adjacent to or in your Queen\'s attack range.' },
  { id: 'yandere',      piece: 'Q', name: 'Yandere',                rarity: 'Mythical',  uses: 1, sell: 1400, desc: 'While your Royal is in CHECK, Queen teleports to & instantly murders the piece threatening your Royal!' },
  { id: 'chaffia',      piece: 'Q', name: 'Chaffia',                rarity: 'Legendary', uses: 1, sell: 600,  desc: '8:35 PM: Queen snaps into split-personality Red Hand rampage, slaughtering EVERYTHING in a random ray!' },
  // KING
  { id: 'bodyguard',    piece: 'K', name: 'Bodyguard Protocol',     rarity: 'Common',    uses: 0, sell: 180,  passive: true, desc: 'Passive: Allied Pawns touching your King/Tsar cannot be captured!' },
  { id: 'swap_K',       piece: 'K', name: 'Swap (King)',            rarity: 'Rare',      uses: 3, sell: 10,   desc: 'Swap places with any non-Royal piece adjacent to your King.' },
  { id: 'tidal_wave',   piece: 'K', name: 'Domain Expansion: Tidal Wave', rarity: 'Legendary', uses: 1, sell: 2200, desc: 'Unleashes an expanding ring of Tidal Waves (🌊) from your Royal—drowning pieces worth ≤2 pts and knocking all others back!' }
];

/* ========================================================================
   PERSISTENT SAVE STATE (LOCALSTORAGE)
   ======================================================================== */
const DEFAULT_SAVE = {
  elo: 200,
  gelo: 250,
  boxSlots: 2,
  ownedBox: {},
  equippedBox: [],
  pieceSlots: { P: 2, R: 2, N: 2, B: 2, Q: 2, K: 2 },
  ownedEnchants: {},
  equippedEnchants: { P: [], R: [], N: [], B: [], Q: [], K: [] },
  pityBox: 0,
  pityEnchant: 0,
  uiMode: 'auto'
};

function loadSave() {
  try {
    const parsed = JSON.parse(localStorage.getItem('illess_save_v5') || 'null');
    if (!parsed) return structuredClone(DEFAULT_SAVE);
    return {
      ...structuredClone(DEFAULT_SAVE),
      ...parsed,
      pieceSlots: { ...DEFAULT_SAVE.pieceSlots, ...(parsed.pieceSlots || {}) },
      ownedEnchants: { ...DEFAULT_SAVE.ownedEnchants, ...(parsed.ownedEnchants || {}) },
      equippedEnchants: { ...DEFAULT_SAVE.equippedEnchants, ...(parsed.equippedEnchants || {}) }
    };
  } catch {
    return structuredClone(DEFAULT_SAVE);
  }
}

let save = loadSave();

function commitSave() {
  localStorage.setItem('illess_save_v5', JSON.stringify(save));
  document.getElementById('elo-count').textContent = save.elo;
  document.getElementById('gelo-count').textContent = save.gelo;
  const bp = document.getElementById('box-pity-info');
  const ep = document.getElementById('ench-pity-info');
  if (bp) bp.innerHTML = save.pityBox >= 2
    ? `✨ <strong>PITY ACTIVE:</strong> Next Box guarantees Uncommon+ & prioritizes unowned!`
    : `🛡️ Bad-Luck Pity: <strong>${save.pityBox} / 2</strong> Common pulls (guarantees Uncommon+ at 2)`;
  if (ep) ep.innerHTML = save.pityEnchant >= 3
    ? `✨ <strong>PITY ACTIVE:</strong> Next Tome guarantees Rare+ & prioritizes unowned!`
    : `🛡️ Bad-Luck Pity: <strong>${save.pityEnchant} / 3</strong> Common pulls (guarantees Rare+ at 3)`;
}

/* ========================================================================
   UI MODE SWITCHER (AUTO / MOBILE / PC)
   ======================================================================== */
function detectIsMobileDevice() {
  return window.innerWidth <= 820 || ('ontouchstart' in window && window.innerWidth <= 1024);
}

function applyUiMode() {
  const mode = save.uiMode || 'auto';
  const useMobile = mode === 'mobile' || (mode === 'auto' && detectIsMobileDevice());
  document.body.classList.toggle('ui-mobile', useMobile);
  document.body.classList.toggle('ui-pc', !useMobile);
  const btn = document.getElementById('ui-mode-btn');
  if (btn) {
    btn.textContent = mode === 'auto'
      ? (useMobile ? '📱 UI: Auto' : '🖥️ UI: Auto')
      : mode === 'mobile' ? '📱 UI: Mobile' : '🖥️ UI: PC';
  }
}

function cycleUiMode() {
  const order = ['auto', 'mobile', 'pc'];
  save.uiMode = order[(order.indexOf(save.uiMode || 'auto') + 1) % order.length];
  applyUiMode();
  commitSave();
}

window.addEventListener('resize', () => {
  if ((save.uiMode || 'auto') === 'auto') applyUiMode();
});

function switchMobileHudTab(tab) {
  ['abils', 'bots', 'feed'].forEach(t => {
    document.getElementById(`mhud-btn-${t}`).classList.toggle('active-tab', t === tab);
    document.getElementById(`mpane-${t}`).classList.toggle('m-active', t === tab);
  });
}

function switchMobileSubCard(view, card) {
  if (view === 'inv') {
    document.getElementById('minv-tab-box').classList.toggle('active-tab', card === 'box');
    document.getElementById('minv-tab-ench').classList.toggle('active-tab', card === 'ench');
    document.getElementById('inv-card-box').classList.toggle('m-card-active', card === 'box');
    document.getElementById('inv-card-ench').classList.toggle('m-card-active', card === 'ench');
  } else {
    document.getElementById('mshop-tab-box').classList.toggle('active-tab', card === 'box');
    document.getElementById('mshop-tab-ench').classList.toggle('active-tab', card === 'ench');
    document.getElementById('shop-card-box').classList.toggle('m-card-active', card === 'box');
    document.getElementById('shop-card-ench').classList.toggle('m-card-active', card === 'ench');
  }
}
