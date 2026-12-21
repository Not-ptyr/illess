/* ========================================================================
   ILLESS — CATALOGS, RARITIES, BOTS & LOCAL SAVE STATE (data.js)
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
  tsar:        { id: 'tsar',        name: 'Tsar',                      rarity: 'Common',   uses: 2, icon: '🔩', sell: 50,   desc: 'Toggle King <-> Tsar (2-tile diagonal strikes + 1-hit Iron Plating shield).' },
  summon:      { id: 'summon',      name: 'Summon',                    rarity: 'Uncommon', uses: 1, icon: '🌀', sell: 150,  desc: 'Summon any piece (except Pawn) on your 5 rows (Amazon unlocks Turn 3; dips after 3 caps).' },
  bomberman:   { id: 'bomberman',   name: 'Bomberman',                 rarity: 'Rare',     uses: 1, icon: '💣', sell: 160,  desc: 'Plant a bomb on an enemy piece. When it captures, it explodes 3x3 (sparing your pieces).' },
  minefield:   { id: 'minefield',   name: 'Minefield',                 rarity: 'Rare',     uses: 1, icon: '💥', sell: 220,  desc: 'Plant 3 invisible landmines on empty squares. Stepping on one triggers a 3x3 blast on non-Royals.' },
  oh_a_dollar: { id: 'oh_a_dollar', name: 'O, a dollar!',              rarity: 'Rare',     uses: 1, icon: '💵', sell: 260,  desc: 'Drop 10 Gelo on an empty square. If the enemy fails to claim it within 5 turns, their best piece IMPLODES.' },
  get_out:     { id: 'get_out',     name: 'Get Out Of Mate Free Card', rarity: 'Epic',     uses: 1, icon: '🃏', sell: 500,  desc: 'Auto-triggers when your King/Tsar is captured, teleporting them to any random square.' },
  mystery_box: { id: 'mystery_box', name: 'Mystery Box',               rarity: 'Epic',     uses: 1, icon: '🎁', sell: 250,  desc: 'Turn an allied piece into a Box (King move). When captured, transforms into any standard/modded piece.' },
  confusion:   { id: 'confusion',   name: 'Confusion',                 rarity: 'Epic',     uses: 1, icon: '😵‍💫', sell: 420, desc: 'For 3 turns, every non-Royal piece on the board moves with randomized piece rules each turn.' },
  necromancy:  { id: 'necromancy',  name: 'Necromancy',                rarity: 'Mythical', uses: 1, icon: '💀', sell: 950,  desc: 'Revive your highest-value fallen ally onto your back 2 rows as an immortal permanent piece.' },
  lobotomy:    { id: 'lobotomy',    name: 'Lobotomy',                  rarity: 'Mythical', uses: 1, icon: '🧠', sell: 1200, desc: 'Shuffles ALL non-Royal pieces between both players and masks them as 🤡 until moved or captured!' },
  undo:        { id: 'undo',        name: 'Undo',                      rarity: 'Mythical', uses: 3, icon: '⏪', sell: 1500, desc: 'Turn back time 1 full turn to make a better move.' },
  did_you_see_that: { id: 'did_you_see_that', name: 'Did you see that?', rarity: 'Ancient', uses: 1, icon: '🦴', sell: 5500, desc: 'A skeleton sprints across the screen in 0.15s! Enemy is so spooked you get 2 turns in a row.' }
};

const ENCHANT_CATALOG = [
  // Pawn
  { id: 'swap_p',       piece: 'P', name: 'Swap (Pawn)',             rarity: 'Common',    uses: 3, sell: 25,   desc: 'Swap positions with any non-Royal piece adjacent to or in attack range.' },
  { id: 'check_em',     piece: 'P', name: "Check 'Em",               rarity: 'Uncommon',  uses: 2, sell: 150,  desc: 'Jump diagonally over an adjacent enemy piece to capture it.' },
  { id: 'pawncast',     piece: 'P', name: 'PawnCast',                rarity: 'Uncommon',  uses: 2, sell: 190,  desc: 'Starts yapping so hard that every piece in a 3x3 radius is frozen for 1 turn.' },
  { id: 'mitosis',      piece: 'P', name: 'Mitosis',                 rarity: 'Rare',      uses: 2, sell: 180,  desc: 'Split this Pawn into two Pawns side-by-side.' },
  { id: 'en_pass_salt', piece: 'P', name: 'En, Pass the salt!',      rarity: 'Epic',      uses: 3, sell: 250,  desc: 'Perform En Passant at any moment against any adjacent enemy non-Royal piece.' },
  { id: 'kamikaze',     piece: 'P', name: 'Kamikaze',                rarity: 'Epic',      uses: 1, sell: 320,  desc: 'Detonate this Pawn in a 3x3 explosion, wiping out all non-Royal pieces around it.' },
  { id: 'main_character', piece: 'P', name: 'Main Character Syndrome', rarity: 'Mythical', uses: 1, sell: 1100, desc: 'Gains a 2nd-life shield and promotes to a Queen 2 rows early.' },

  // Rook
