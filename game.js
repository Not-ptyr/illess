/* ========================================================================
   ILLESS — CHESS ENGINE, ABILITIES, BOT AI & GACHA (game.js)
   ======================================================================== */

let currentBot = 'easer';
let playerColor = 'w';
let board = [];
let turnColor = 'w';
let turnNum = 1;
let gameOver = false;
let selectedSq = null;
let validMoves = [];
let pendingAction = null;
let historyStack = [];
let playerCharges = {};
let botCharges = {};
let botLoadout = { box: [], enchants: {} };
let extraTurns = { w: 0, b: 0 };
let confusionTurns = 0;
let confusionMap = {};
let dollarDrops = [];
let duplicatesThisTurn = 0;

let selectedInvPiece = 'P';
let boxBoosts = 0;
let enchantBoosts = 0;

let arrowMode = false;
let boardArrows = [];
let arrowDragStart = null;

const PIECE_VALS = { P: 1, N: 3, B: 3, R: 5, PONY: 5, GUARD: 5, Q: 9, AMAZON: 12, K: 100, TSAR: 100, MBOX: 2, SROOK: 4 };

const isRoyal = (p) => p && (p.type === 'K' || p.type === 'TSAR');
const hasEnchant = (color, baseType, encId) => {
  if (color === playerColor) return (save.equippedEnchants[baseType] || []).includes(encId);
  return (botLoadout.enchants[baseType] || []).includes(encId);
};
const isProtectedByBodyguard = (r, c) => {
  const p = board[r][c];
  if (!p || p.type !== 'P' || !hasEnchant(p.color, 'K', 'bodyguard')) return false;
  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      if (!dr && !dc) continue;
      const nr = r + dr, nc = c + dc;
      if (inBounds(nr, nc) && board[nr][nc] && board[nr][nc].color === p.color && isRoyal(board[nr][nc])) return true;
    }
  }
  return false;
};

/* ========================================================================
   BOT LOADOUT & MATCH INITIALIZATION
   ======================================================================== */
function generateBotLoadout(botKey) {
  const bot = BOTS[botKey];
  const allowedRarities = RARITIES.slice(0, bot.maxRarityIdx + 1).map(r => r.name);
  const validEnchants = ENCHANT_CATALOG.filter(e => allowedRarities.includes(e.rarity));
  const validBoxes = Object.values(BOX_CATALOG).filter(b => allowedRarities.includes(b.rarity));

  const enchants = { P: [], R: [], N: [], B: [], Q: [], K: [] };
  const encCount = botKey === 'easer' ? 1 : botKey === 'norem' ? 2 : 4;
  for (let i = 0; i < encCount; i++) {
    const pick = validEnchants[Math.floor(Math.random() * validEnchants.length)];
    if (pick && enchants[pick.piece].length < 2) enchants[pick.piece].push(pick.id);
  }

  const box = [];
  const boxCount = botKey === 'easer' ? 1 : botKey === 'norem' ? 1 : 2;
  for (let i = 0; i < boxCount; i++) {
    const pick = validBoxes[Math.floor(Math.random() * validBoxes.length)];
    if (pick) box.push(pick.id);
  }
  return { box, enchants };
}

function togglePlayerColor() {
  playerColor = playerColor === 'w' ? 'b' : 'w';
  document.getElementById('side-toggle-btn').textContent = playerColor === 'w' ? '⚪ White' : '⚫ Black';
  startNewGame();
}

function startNewGame() {
  board = Array.from({ length: 8 }, () => Array(8).fill(null));
  turnColor = 'w';
  turnNum = 1;
  gameOver = false;
  selectedSq = null;
  validMoves = [];
  pendingAction = null;
  historyStack = [];
  boardArrows = [];
  extraTurns = { w: 0, b: 0 };
  confusionTurns = 0;
  confusionMap = {};
  dollarDrops = [];
  duplicatesThisTurn = 0;
  botLoadout = generateBotLoadout(currentBot);

  const backRank = ['R', 'N', 'B', 'Q', 'K', 'B', 'N', 'R'];
  for (let c = 0; c < 8; c++) {
    board[0][c] = makePiece('b', backRank[c]);
    board[1][c] = makePiece('b', 'P');
    board[6][c] = makePiece('w', 'P');
    board[7][c] = makePiece('w', backRank[c]);
  }

  playerCharges = {};
  (save.equippedBox || []).forEach(id => {
    if (BOX_CATALOG[id]) playerCharges[id] = (playerCharges[id] || 0) + BOX_CATALOG[id].uses;
  });

  botCharges = {};
  botLoadout.box.forEach(id => {
    if (BOX_CATALOG[id]) botCharges[id] = (botCharges[id] || 0) + BOX_CATALOG[id].uses;
  });

  document.getElementById('match-log').innerHTML = '';
  logMsg(`⚔️ Match started vs ${BOTS[currentBot].name} (${BOTS[currentBot].elo} Elo) • You play ${playerColor === 'w' ? 'White' : 'Black'}.`);

  const botInfoEl = document.getElementById('bot-loadout-info');
  if (botInfoEl) {
    const bNames = botLoadout.box.map(id => BOX_CATALOG[id]?.name).filter(Boolean);
    const eNames = Object.values(botLoadout.enchants).flat().map(id => ENCHANT_CATALOG.find(e => e.id === id)?.name).filter(Boolean);
    botInfoEl.textContent = `Bot Gear: ${[...bNames, ...eNames].join(', ') || 'None'}`;
  }

  renderAll();
  if (turnColor !== playerColor) setTimeout(runBotTurn, 420);
}

function makePiece(color, type) {
  let actualType = type;
  if (type === 'N' && hasEnchant(color, 'N', 'pony_enc')) actualType = 'PONY';
  const baseType = ['P', 'R', 'N', 'B', 'Q', 'K'].includes(type) ? type : 'N';
  const charges = {};
  const eqList = color === playerColor ? (save.equippedEnchants[baseType] || []) : (botLoadout.enchants[baseType] || []);
  eqList.forEach(id => {
    const def = ENCHANT_CATALOG.find(e => e.id === id);
    if (def && !def.passive) charges[id] = (charges[id] || 0) + def.uses;
  });
  return {
    color,
    type: actualType,
    baseType,
    shield: false,
    bombed: false,
    mine: false,
    frozen: 0,
    lobotomized: false,
    gaslit: false,
    sandiUses: 0,
    buffs: { knightPos: 0, flamboyant: 0, ponSession: 0 },
    charges,
    summonCapsLeft: null
  };
}

function cloneBoardState() {
  return structuredClone({ board, turnColor, turnNum, playerCharges, botCharges, extraTurns, confusionTurns, confusionMap, dollarDrops, duplicatesThisTurn });
}

function logMsg(msg) {
  const box = document.getElementById('match-log');
  if (!box) return;
  const div = document.createElement('div');
  div.textContent = msg;
  box.prepend(div);
}

/* ========================================================================
   BOARD INTERACTION & PLANNING ARROWS
   ======================================================================== */
function toggleArrowMode() {
  arrowMode = !arrowMode;
  const btn = document.getElementById('arrow-mode-btn');
  if (btn) {
    btn.textContent = arrowMode ? '🏹 On' : '🏹 Off';
    btn.classList.toggle('gold-btn', arrowMode);
  }
}

function getSquareFromEvent(e) {
  const wrap = document.getElementById('board-wrap');
  const rect = wrap.getBoundingClientRect();
  const clientX = e.touches ? e.touches[0].clientX : e.clientX;
  const clientY = e.touches ? e.touches[0].clientY : e.clientY;
  const colIdx = Math.floor(((clientX - rect.left) / rect.width) * 8);
  const rowIdx = Math.floor(((clientY - rect.top) / rect.height) * 8);
  if (colIdx < 0 || colIdx > 7 || rowIdx < 0 || rowIdx > 7) return null;
  return playerColor === 'w' ? { r: rowIdx, c: colIdx } : { r: 7 - rowIdx, c: 7 - colIdx };
}

function initArrowListeners() {
  const wrap = document.getElementById('board-wrap');
  wrap.addEventListener('pointerdown', (e) => {
    if (e.button === 2 || arrowMode) arrowDragStart = getSquareFromEvent(e);
  });
  wrap.addEventListener('pointerup', (e) => {
    if (!arrowDragStart) return;
    const endSq = getSquareFromEvent(e);
    if (endSq && (endSq.r !== arrowDragStart.r || endSq.c !== arrowDragStart.c)) {
      const idx = boardArrows.findIndex(a => a.from.r === arrowDragStart.r && a.from.c === arrowDragStart.c && a.to.r === endSq.r && a.to.c === endSq.c);
      if (idx >= 0) boardArrows.splice(idx, 1);
      else boardArrows.push({ from: arrowDragStart, to: endSq });
      renderArrows();
    }
    arrowDragStart = null;
  });
}

function renderArrows() {
  const svg = document.getElementById('arrow-layer');
  if (!svg) return;
  const defs = svg.querySelector('defs').outerHTML;
  let paths = '';
  const toDisp = (sq) => playerColor === 'w' ? { x: sq.c * 100 + 50, y: sq.r * 100 + 50 } : { x: (7 - sq.c) * 100 + 50, y: (7 - sq.r) * 100 + 50 };

  boardArrows.forEach(a => {
    const p1 = toDisp(a.from);
    const p2 = toDisp(a.to);
    const dr = Math.abs(a.to.r - a.from.r);
    const dc = Math.abs(a.to.c - a.from.c);
    if ((dr === 2 && dc === 1) || (dr === 1 && dc === 2)) {
      const mid = dr === 2 ? { x: p1.x, y: p2.y } : { x: p2.x, y: p1.y };
      paths += `<polyline points="${p1.x},${p1.y} ${mid.x},${mid.y} ${p2.x},${p2.y}" fill="none" stroke="rgba(251, 191, 36, 0.88)" stroke-width="14" stroke-linecap="round" stroke-linejoin="round" marker-end="url(#arrowhead)" />`;
    } else {
      paths += `<line x1="${p1.x}" y1="${p1.y}" x2="${p2.x}" y2="${p2.y}" stroke="rgba(251, 191, 36, 0.88)" stroke-width="14" stroke-linecap="round" marker-end="url(#arrowhead)" />`;
    }
  });
  svg.innerHTML = defs + paths;
}

function onSquareClick(r, c) {
  if (gameOver || turnColor !== playerColor || arrowMode) return;
  if (boardArrows.length > 0) { boardArrows = []; renderArrows(); }

  if (pendingAction) {
    handlePendingTarget(r, c);
    return;
  }

  const clicked = board[r][c];
  const moveMatch = validMoves.find(m => m.r === r && m.c === c);

  if (selectedSq && moveMatch) {
    executeMove(selectedSq.r, selectedSq.c, moveMatch);
    return;
  }

  if (clicked && clicked.color === playerColor) {
    if (clicked.frozen > 0) {
      logMsg(`🎙️ ${PIECE_META[clicked.type].name} is frozen by PawnCast!`);
      return;
    }
    selectedSq = { r, c };
    validMoves = getLegalMoves(r, c);
  } else {
    selectedSq = null;
    validMoves = [];
  }
  renderAll();
}

/* ========================================================================
   MOVEMENT & CHECK DETECTION
   ======================================================================== */
const inBounds = (r, c) => r >= 0 && r < 8 && c >= 0 && c < 8;

function isSquareAttacked(tr, tc, byColor) {
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = board[r][c];
      if (!p || p.color !== byColor) continue;
      if (getPseudoMoves(r, c, true).some(m => m.r === tr && m.c === tc)) return true;
    }
  }
  return false;
}

function isRoyalInCheck(color) {
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = board[r][c];
      if (p && p.color === color && isRoyal(p)) {
        if (isSquareAttacked(r, c, color === 'w' ? 'b' : 'w')) return { r, c };
      }
    }
  }
  return null;
}

function getLegalMoves(r, c) {
  const p = board[r][c];
  if (!p || p.frozen > 0) return [];
  const raw = getPseudoMoves(r, c, false);
  if (p.color === playerColor) return raw;
  return raw.filter(m => {
    const snap = structuredClone(board);
    board[m.r][m.c] = board[r][c];
    board[r][c] = null;
    const stillInCheck = isRoyalInCheck(p.color);
    board = snap;
    return !stillInCheck;
  });
}

function getPseudoMoves(r, c, attackOnly = false) {
  const p = board[r][c];
  if (!p || p.frozen > 0) return [];
  const moves = [];
  const enemy = p.color === 'w' ? 'b' : 'w';
  const dir = p.color === 'w' ? -1 : 1;

  const canHitTarget = (tr, tc) => {
    const t = board[tr][tc];
    if (!t) return true;
    if (t.color === p.color || isProtectedByBodyguard(tr, tc)) return false;
    return true;
  };

  if (p.sandiActive) {
    for (let dr = -2; dr <= 2; dr++) {
      for (let dc = -2; dc <= 2; dc++) {
        if (!dr && !dc) continue;
        const nr = r + dr, nc = c + dc;
        if (!inBounds(nr, nc) || !canHitTarget(nr, nc)) continue;
        const t = board[nr][nc];
        if (t && isRoyal(t)) continue;
        moves.push({ r: nr, c: nc, cap: !!t, sandiStep: true });
      }
    }
    return moves;
  }

  if (p.raceHorseStep) {
    [[-2,-1],[-2,1],[-1,-2],[-1,2],[1,-2],[1,2],[2,-1],[2,1]].forEach(([dr, dc]) => {
      const nr = r + dr, nc = c + dc;
      if (inBounds(nr, nc) && canHitTarget(nr, nc)) moves.push({ r: nr, c: nc, cap: !!board[nr][nc] });
    });
    return moves;
  }

  let effType = p.type;
  if (confusionTurns > 0 && !isRoyal(p) && confusionMap[p.type]) effType = confusionMap[p.type];

  const addSlide = (dirs, maxSteps = 8, canJump = false) => {
    for (const [dr, dc] of dirs) {
      let jumped = [];
      for (let s = 1; s <= maxSteps; s++) {
        const nr = r + dr * s, nc = c + dc * s;
        if (!inBounds(nr, nc)) break;
        const target = board[nr][nc];
        if (!target) {
          moves.push({ r: nr, c: nc, trample: jumped.length >= 2 ? [...jumped] : [] });
        } else {
          if (target.color === enemy && !isProtectedByBodyguard(nr, nc)) {
            moves.push({ r: nr, c: nc, cap: true, trample: jumped.length >= 2 ? [...jumped] : [] });
          }
          if (!canJump) break;
          if (target.color === enemy && !isRoyal(target) && !isProtectedByBodyguard(nr, nc)) jumped.push({ r: nr, c: nc });
        }
      }
    }
  };

  const addKnight = () => {
    [[-2,-1],[-2,1],[-1,-2],[-1,2],[1,-2],[1,2],[2,-1],[2,1]].forEach(([dr, dc]) => {
      const nr = r + dr, nc = c + dc;
      if (inBounds(nr, nc) && canHitTarget(nr, nc)) moves.push({ r: nr, c: nc, cap: !!board[nr][nc] });
    });
  };

  const addKing = () => {
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        if (!dr && !dc) continue;
        const nr = r + dr, nc = c + dc;
        if (inBounds(nr, nc) && canHitTarget(nr, nc)) moves.push({ r: nr, c: nc, cap: !!board[nr][nc] });
      }
    }
  };

  if (effType === 'P') {
    if (!attackOnly && inBounds(r + dir, c) && !board[r + dir][c]) {
      moves.push({ r: r + dir, c });
      const startRow = p.color === 'w' ? 6 : 1;
      if (r === startRow && !board[r + dir * 2][c]) moves.push({ r: r + dir * 2, c });
    }
    [-1, 1].forEach(dc => {
      const nr = r + dir, nc = c + dc;
      if (inBounds(nr, nc) && board[nr][nc] && board[nr][nc].color === enemy && !isProtectedByBodyguard(nr, nc)) {
        moves.push({ r: nr, c: nc, cap: true });
      }
      if ((p.charges.check_em || 0) > 0 && inBounds(r + dir * 2, c + dc * 2)) {
        const mid = board[nr]?.[nc];
        const land = board[r + dir * 2][c + dc * 2];
        if (mid && mid.color === enemy && !isRoyal(mid) && !isProtectedByBodyguard(nr, nc) && !land) {
          moves.push({ r: r + dir * 2, c: c + dc * 2, checkEmJump: { r: nr, c: nc } });
        }
      }
    });
  } else if (effType === 'R') {
    addSlide([[1,0],[-1,0],[0,1],[0,-1]], 8, p.buffs.ponSession > 0);
  } else if (effType === 'B') {
    addSlide([[1,1],[1,-1],[-1,1],[-1,-1]], 8, false);
    if (p.buffs.flamboyant > 0) addSlide([[1,0],[-1,0],[0,1],[0,-1]], 8, false);
    if (p.buffs.knightPos > 0) addKnight();
  } else if (effType === 'Q') {
    addSlide([[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]], 8, false);
  } else if (effType === 'K') {
    addKing();
  } else if (effType === 'TSAR') {
    addKing();
    [[1,1],[1,-1],[-1,1],[-1,-1]].forEach(([dr, dc]) => {
      const nr = r + dr * 2, nc = c + dc * 2;
      if (inBounds(nr, nc) && board[nr][nc] && board[nr][nc].color === enemy && !isProtectedByBodyguard(nr, nc)) {
        moves.push({ r: nr, c: nc, cap: true });
      }
    });
  } else if (effType === 'PONY') {
    const upDir = p.color === 'w' ? -1 : 1;
    addSlide([[0,1],[0,-1]], 8, true);
    addSlide([[upDir,0]], 3, true);
  } else if (effType === 'GUARD') {
    addKing();
    addSlide([[1,1],[1,-1],[-1,1],[-1,-1]], 8, false);
  } else if (effType === 'AMAZON') {
    addSlide([[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]], 8, true);
    addKnight();
  } else if (effType === 'MBOX') {
    addKing();
  }
  return moves;
}

/* ========================================================================
   MOVE EXECUTION & COMBAT TRIGGERS
   ======================================================================== */
function spawnSandiGhost(r, c, piece) {
  const wrap = document.getElementById('board-wrap');
  if (!wrap) return;
  const dispR = playerColor === 'w' ? r : 7 - r;
  const dispC = playerColor === 'w' ? c : 7 - c;
  const g = document.createElement('div');
  g.className = `sandi-board-ghost piece ${piece.color === 'w' ? 'white' : 'black'}`;
  g.style.top = `${dispR * 12.5}%`;
  g.style.left = `${dispC * 12.5}%`;
  g.textContent = PIECE_META[piece.type][piece.color];
  wrap.appendChild(g);
  setTimeout(() => g.remove(), 1500);
}

function triggerAreaExplosion(cr, cc, safeColor) {
  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      if (!dr && !dc) continue;
      const nr = cr + dr, nc = cc + dc;
      if (!inBounds(nr, nc)) continue;
      const v = board[nr][nc];
      if (!v || isRoyal(v)) continue;
      if (safeColor && v.color === safeColor) continue;
      if (isProtectedByBodyguard(nr, nc)) continue;
      logMsg(`💥 ${PIECE_META[v.type].name} caught in the explosion!`);
      board[nr][nc] = null;
    }
  }
}

function executeMove(fr, fc, move) {
  historyStack.push(cloneBoardState());
  const p = board[fr][fc];
  p.lobotomized = false;
  const target = board[move.r][move.c];

  if (p.sandiActive) spawnSandiGhost(fr, fc, p);

  if (move.trample && move.trample.length > 0) {
    move.trample.forEach(pos => {
      const victim = board[pos.r][pos.c];
      if (victim && victim.color !== p.color && !isRoyal(victim) && !isProtectedByBodyguard(pos.r, pos.c)) {
        logMsg(`🏇 ${PIECE_META[p.type].name} trampled ${PIECE_META[victim.type].name}!`);
        board[pos.r][pos.c] = null;
      }
    });
  }

  if (move.checkEmJump) {
    const v = board[move.checkEmJump.r][move.checkEmJump.c];
    logMsg(`⚡ Check 'Em! Pawn jumped and captured ${PIECE_META[v.type].name}!`);
    board[move.checkEmJump.r][move.checkEmJump.c] = null;
    p.charges.check_em = Math.max(0, (p.charges.check_em || 1) - 1);
  }

  if (target) {
    target.lobotomized = false;
    if (target.shield) {
      target.shield = false;
      target.gaslit = false;
      logMsg(`🛡️ ${PIECE_META[target.type].name}'s 2nd Life Shield deflected the attack & knocked ${PIECE_META[p.type].name} back!`);
      const kbR = Math.max(0, Math.min(7, fr - Math.sign(move.r - fr)));
      const kbC = Math.max(0, Math.min(7, fc - Math.sign(move.c - fc)));
      if (!board[kbR][kbC] && (kbR !== fr || kbC !== fc)) {
        board[kbR][kbC] = p;
        board[fr][fc] = null;
      }
      endTurn();
      return;
    }

    if (isRoyal(target)) {
      const defCharges = target.color === playerColor ? playerCharges : botCharges;
      if ((defCharges.get_out || 0) > 0) {
        defCharges.get_out--;
        const empties = [];
        for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) if (!board[r][c]) empties.push({ r, c });
        if (empties.length > 0) {
          const spot = empties[Math.floor(Math.random() * empties.length)];
          board[spot.r][spot.c] = target;
          logMsg(`🃏 GET OUT OF MATE FREE CARD! ${PIECE_META[target.type].name} teleported to safety!`);
        }
      } else {
        board[move.r][move.c] = p;
        board[fr][fc] = null;
        handleMatchEnd(p.color === playerColor);
        return;
      }
    } else if (target.type === 'MBOX') {
      const pool = ['Q', 'R', 'B', 'N', 'PONY', 'TSAR', 'GUARD', 'AMAZON'];
      const rolled = pool[Math.floor(Math.random() * pool.length)];
      logMsg(`🎁 Mystery Box shattered and transformed into ${PIECE_META[rolled].name}!`);
      board[move.r][move.c] = makePiece(target.color, rolled);
      board[fr][fc] = null;
      endTurn();
      return;
    } else {
      logMsg(`${p.color === 'w' ? '⚪' : '⚫'} ${PIECE_META[p.type].name} captured ${PIECE_META[target.type].name}.`);
      if (p.summonCapsLeft !== null) {
        p.summonCapsLeft--;
        if (p.summonCapsLeft <= 0) {
          logMsg(`🦄 Summoned Amazon hit 3 captures and dipped!`);
          board[fr][fc] = null;
          endTurn();
          return;
        }
      }
    }
  }

  board[move.r][move.c] = p;
  board[fr][fc] = null;

  const dIdx = dollarDrops.findIndex(d => d.r === move.r && d.c === move.c);
  if (dIdx >= 0) {
    dollarDrops.splice(dIdx, 1);
    if (p.color === playerColor) {
      save.gelo += 10;
      commitSave();
      logMsg(`💵 O, a dollar! You picked up +10 Gelo!`);
    } else {
      logMsg(`💵 ${BOTS[currentBot].name} picked up the 10 Gelo bill before it could implode!`);
    }
  }

  if (target && p.bombed) {
    p.bombed = false;
    logMsg(`💣 BOMBERMAN DETONATED on ${PIECE_META[target.type].name}!`);
    triggerAreaExplosion(move.r, move.c, p.bombedBy);
    board[move.r][move.c] = null;
  }

  if (board[move.r][move.c] && board[move.r][move.c].mine) {
    board[move.r][move.c].mine = false;
    logMsg(`💥 LANDMINE TRIGGERED! 3x3 blast!`);
    triggerAreaExplosion(move.r, move.c, null);
    if (!isRoyal(board[move.r][move.c])) board[move.r][move.c] = null;
  }

  if (p.type === 'P' && board[move.r][move.c] === p) {
    const isMainChar = hasEnchant(p.color, 'P', 'main_character') && p.shield;
    const promoRow = isMainChar ? (p.color === 'w' ? 2 : 5) : (p.color === 'w' ? 0 : 7);
    if ((p.color === 'w' && move.r <= promoRow) || (p.color === 'b' && move.r >= promoRow)) {
      const upgraded = makePiece(p.color, 'Q');
      upgraded.shield = p.shield;
      board[move.r][move.c] = upgraded;
      logMsg(isMainChar ? `👑💀 MAIN CHARACTER SYNDROME! Pawn promoted to Queen 2 rows early!` : `👑 Pawn promoted to Queen!`);
    }
  }

  if (p.sandiActive && board[move.r][move.c] === p) {
    p.sandiSteps--;
    if (move.cap) p.sandiCaps--;
    if (p.sandiSteps > 0 && p.sandiCaps > 0) {
      selectedSq = { r: move.r, c: move.c };
      validMoves = getLegalMoves(move.r, move.c);
      renderAll();
      return;
    } else {
      p.sandiActive = false;
      logMsg(`⚡ Sandevistan overdrive ended.`);
    }
  }

  if (p.raceHorseStep && board[move.r][move.c] === p) {
    p.raceHorseStep = false;
    logMsg(`🐎 Race Horse 2nd jump!`);
    selectedSq = { r: move.r, c: move.c };
    validMoves = getLegalMoves(move.r, move.c);
    renderAll();
    return;
  }

  endTurn();
}

function endTurn() {
  selectedSq = null;
  validMoves = [];
  pendingAction = null;
  duplicatesThisTurn = 0;

  for (let i = dollarDrops.length - 1; i >= 0; i--) {
    const d = dollarDrops[i];
    if (d.owner !== turnColor) {
      d.turnsLeft--;
      if (d.turnsLeft <= 0) {
        dollarDrops.splice(i, 1);
        const victimColor = d.owner === 'w' ? 'b' : 'w';
        let best = null, bestVal = -1;
        for (let r = 0; r < 8; r++) {
          for (let c = 0; c < 8; c++) {
            const q = board[r][c];
            if (q && q.color === victimColor && !isRoyal(q) && !isProtectedByBodyguard(r, c)) {
              const val = PIECE_VALS[q.type] || 1;
              if (val > bestVal) { bestVal = val; best = { r, c, p: q }; }
            }
          }
        }
        if (best) {
          logMsg(`💵💥 O, A DOLLAR! Time ran out — ${PIECE_META[best.p.type].name} IMPLODED!`);
          board[best.r][best.c] = null;
        }
      }
    }
  }

  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = board[r][c];
      if (!p) continue;
      if (p.color === turnColor) {
        if (p.buffs.knightPos > 0) p.buffs.knightPos--;
        if (p.buffs.flamboyant > 0) p.buffs.flamboyant--;
        if (p.buffs.ponSession > 0) p.buffs.ponSession--;
      } else if (p.frozen > 0) {
        p.frozen--;
      }
    }
  }

  if (confusionTurns > 0) {
    confusionTurns--;
    if (confusionTurns > 0) randomizeConfusionMap();
    else { confusionMap = {}; logMsg(`😵‍💫 Confusion wore off.`); }
  }

  if (extraTurns[turnColor] > 0) {
    extraTurns[turnColor]--;
    turnNum++;
    logMsg(`🦴 Bonus Turn! ${turnColor === 'w' ? 'White' : 'Black'} moves again!`);
    renderAll();
    if (!gameOver && turnColor !== playerColor) setTimeout(runBotTurn, 420);
    return;
  }

  turnColor = turnColor === 'w' ? 'b' : 'w';
  if (turnColor === 'w') turnNum++;

  const chk = isRoyalInCheck(turnColor);
  if (chk) logMsg(`⚠️ CHECK on ${turnColor === 'w' ? 'White' : 'Black'}!`);

  renderAll();
  if (!gameOver && turnColor !== playerColor) setTimeout(runBotTurn, 420);
}

function randomizeConfusionMap() {
  const pool = ['P', 'R', 'N', 'B', 'Q', 'PONY', 'GUARD'];
  ['P', 'R', 'N', 'B', 'Q', 'PONY', 'GUARD', 'AMAZON'].forEach(t => {
    confusionMap[t] = pool[Math.floor(Math.random() * pool.length)];
  });
}

function handleMatchEnd(playerWon) {
  gameOver = true;
  renderAll();
  const bot = BOTS[currentBot];
  const expected = 1 / (1 + Math.pow(10, (bot.elo - save.elo) / 400));
  if (playerWon) {
    const reward = Math.floor(Math.random() * (bot.maxGelo - bot.minGelo + 1)) + bot.minGelo;
    const eloGain = Math.max(8, Math.round(32 * (1 - expected)));
    save.gelo += reward;
    save.elo += eloGain;
    commitSave();
    logMsg(`🏆 VICTORY vs ${bot.name}! +${reward} Gelo & +${eloGain} Elo!`);
  } else {
    const eloLoss = Math.max(5, Math.round(32 * expected));
    save.elo = Math.max(100, save.elo - eloLoss);
    commitSave();
    logMsg(`💀 DEFEAT vs ${bot.name}! -${eloLoss} Elo.`);
  }
}

/* ========================================================================
   BOX ABILITIES & PIECE ENCHANTS
   ======================================================================== */
function triggerBoxAbility(id) {
  if (gameOver || turnColor !== playerColor || (playerCharges[id] || 0) <= 0) return;

  if (id === 'tsar') {
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const p = board[r][c];
        if (p && p.color === playerColor && (p.type === 'K' || p.type === 'TSAR')) {
          p.type = p.type === 'K' ? 'TSAR' : 'K';
          if (p.type === 'TSAR') p.shield = true;
          playerCharges.tsar--;
          logMsg(`🔩 Transformed Royal into ${PIECE_META[p.type].name}!`);
          renderAll();
          return;
        }
      }
    }
  } else if (id === 'undo') {
    if (historyStack.length < 2) { logMsg('⏪ Nothing to undo yet!'); return; }
    historyStack.pop();
    const prev = historyStack.pop();
    board = prev.board;
    turnColor = prev.turnColor;
    turnNum = prev.turnNum;
    extraTurns = prev.extraTurns;
    confusionTurns = prev.confusionTurns;
    confusionMap = prev.confusionMap;
    dollarDrops = prev.dollarDrops;
    duplicatesThisTurn = prev.duplicatesThisTurn;
    playerCharges.undo--;
    logMsg(`⏪ UNDO! Rewound back 1 full turn.`);
    renderAll();
  } else if (id === 'summon') {
    const choices = ['R', 'N', 'B', 'Q', 'PONY', 'TSAR', 'GUARD'];
    if (turnNum >= 3) choices.push('AMAZON');
    openPiecePicker(turnNum < 3 ? 'Summon Piece (Amazon unlocks T3)' : 'Summon Piece (Your 5 Rows)', choices, (chosen) => {
      pendingAction = { type: 'summon', pieceType: chosen };
      logMsg(`🌀 Click any empty square on your 5 rows to summon ${PIECE_META[chosen].name}.`);
      renderAll();
    });
  } else if (id === 'bomberman') {
    pendingAction = { type: 'bomberman' };
    logMsg(`💣 Click an enemy non-Royal piece to plant a bomb.`);
    renderAll();
  } else if (id === 'mystery_box') {
    pendingAction = { type: 'mystery_box' };
    logMsg(`🎁 Click one of your non-Royal pieces to turn it into a Mystery Box.`);
    renderAll();
  } else if (id === 'minefield') {
    const empties = [];
    for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) if (!board[r][c]) empties.push({ r, c });
    for (let i = 0; i < 3 && empties.length > 0; i++) {
      const idx = Math.floor(Math.random() * empties.length);
      const sq = empties.splice(idx, 1)[0];
      board[sq.r][sq.c] = { color: 'neutral', type: 'P', mine: true, hiddenMine: true };
    }
    playerCharges.minefield--;
    logMsg(`💥 MINEFIELD! 3 invisible landmines planted across the board!`);
    renderAll();
  } else if (id === 'oh_a_dollar') {
    pendingAction = { type: 'oh_a_dollar' };
    logMsg(`💵 Click an empty square to drop 10 Gelo bait!`);
    renderAll();
  } else if (id === 'confusion') {
    confusionTurns = 3;
    randomizeConfusionMap();
    playerCharges.confusion--;
    logMsg(`😵‍💫 CONFUSION! Every non-Royal piece's movement is randomized for 3 turns!`);
    renderAll();
  } else if (id === 'necromancy') {
    const pool = ['AMAZON', 'Q', 'R', 'GUARD', 'PONY', 'B', 'N'];
    const backRows = playerColor === 'w' ? [6, 7] : [0, 1];
    const empties = [];
    backRows.forEach(r => { for (let c = 0; c < 8; c++) if (!board[r][c]) empties.push({ r, c }); });
    if (empties.length === 0) { logMsg(`💀 No empty squares on your back 2 rows!`); return; }
    const spot = empties[Math.floor(Math.random() * empties.length)];
    const revType = pool[Math.floor(Math.random() * pool.length)];
    board[spot.r][spot.c] = makePiece(playerColor, revType);
    playerCharges.necromancy--;
    logMsg(`💀 NECROMANCY! Revived an immortal ${PIECE_META[revType].name}!`);
    renderAll();
  } else if (id === 'lobotomy') {
    executeLobotomy(playerColor);
  } else if (id === 'did_you_see_that') {
    executeDidYouSeeThat(playerColor);
  }
}

function executeLobotomy(casterColor) {
  const coords = [], pieces = [];
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = board[r][c];
      if (p && !isRoyal(p) && !p.hiddenMine) {
        coords.push({ r, c });
        pieces.push(p);
      }
    }
  }
  for (let i = pieces.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pieces[i], pieces[j]] = [pieces[j], pieces[i]];
  }
  coords.forEach((pos, idx) => {
    const p = pieces[idx];
    p.color = Math.random() < 0.5 ? 'w' : 'b';
    p.lobotomized = true;
    board[pos.r][pos.c] = p;
  });
  if (casterColor === playerColor) playerCharges.lobotomy--;
  else botCharges.lobotomy--;
  selectedSq = null; validMoves = [];
  logMsg(`🧠🤡 LOBOTOMY! All non-Royal pieces shuffled between players & disguised as 🤡!`);
  renderAll();
}

function executeDidYouSeeThat(casterColor) {
  const skel = document.createElement('div');
  skel.className = 'skeleton-sprint';
  skel.textContent = '💀';
  document.body.appendChild(skel);
  setTimeout(() => skel.remove(), 200);

  extraTurns[casterColor] = (extraTurns[casterColor] || 0) + 1;
  if (casterColor === playerColor) playerCharges.did_you_see_that--;
  else botCharges.did_you_see_that--;
  logMsg(`🦴💀 DID YOU SEE THAT?! Enemy is spooked — ${casterColor === 'w' ? 'White' : 'Black'} gets 2 turns in a row!`);
  renderAll();
}

function triggerPieceEnchant(encId) {
  if (!selectedSq || gameOver || turnColor !== playerColor) return;
  const { r, c } = selectedSq;
  const p = board[r][c];
  if (!p || (p.charges[encId] || 0) <= 0) return;

  if (encId.startsWith('swap_')) {
    pendingAction = { type: 'swap', fr: r, fc: c, encId };
    logMsg(`🔄 Click any non-Royal piece adjacent to or in attack range to swap!`);
    renderAll();
  } else if (encId === 'pawncast') {
    p.charges[encId]--;
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        if (!dr && !dc) continue;
        const nr = r + dr, nc = c + dc;
        if (inBounds(nr, nc) && board[nr][nc] && !board[nr][nc].hiddenMine) board[nr][nc].frozen = 1;
      }
    }
    logMsg(`🎙️ PAWNCAST! Every piece in a 3x3 radius is frozen for 1 turn!`);
    renderAll();
  } else if (encId === 'mitosis') {
    const sides = [[0,-1],[0,1],[-1,0],[1,0]].map(([dr,dc]) => ({ r: r+dr, c: c+dc })).filter(s => inBounds(s.r, s.c) && !board[s.r][s.c]);
    if (!sides.length) { logMsg(`🧬 No adjacent empty square for Mitosis!`); return; }
    board[sides[0].r][sides[0].c] = makePiece(p.color, 'P');
    p.charges[encId]--;
    logMsg(`🧬 MITOSIS! Pawn split into two!`);
    renderAll();
  } else if (encId === 'kamikaze') {
    p.charges[encId]--;
    logMsg(`💥 KAMIKAZE! Pawn detonated in a 3x3 blast!`);
    triggerAreaExplosion(r, c, null);
    board[r][c] = null;
    endTurn();
  } else if (encId === 'main_character') {
    p.shield = true;
    p.charges[encId]--;
    logMsg(`👑💀 MAIN CHARACTER SYNDROME! Pawn gained a 2nd life & early Queen promotion!`);
    renderAll();
  } else if (encId === 'en_pass_salt') {
    pendingAction = { type: 'en_pass_salt', fr: r, fc: c };
    logMsg(`🧂 Click any adjacent enemy non-Royal piece to En Passant!`);
    renderAll();
  } else if (encId === 'pon_session') {
    p.buffs.ponSession = 3;
    p.charges[encId]--;
    logMsg(`🏇 Pon-session active for 3 turns!`);
    renderAll();
  } else if (encId === 'castle_castle') {
    pendingAction = { type: 'castle_castle', fr: r, fc: c };
    logMsg(`🏰 Click your King/Tsar to Castle horizontally or vertically!`);
    renderAll();
  } else if (encId === 'berlin_wall') {
    executeBerlinWall(r, c);
  } else if (encId === 'duplicate') {
    if (duplicatesThisTurn >= 2) { logMsg(`🐎 Max 2 Duplicates per turn!`); return; }
    const sides = [[0,-1],[0,1],[-1,0],[1,0]].map(([dr,dc]) => ({ r: r+dr, c: c+dc })).filter(s => inBounds(s.r, s.c) && !board[s.r][s.c]);
    if (!sides.length) { logMsg(`🐎 No adjacent space to Duplicate!`); return; }
    board[sides[0].r][sides[0].c] = makePiece(p.color, p.type === 'PONY' ? 'PONY' : 'N');
    p.charges[encId]--;
    duplicatesThisTurn++;
    logMsg(`🐎 Duplicated defending ${PIECE_META[p.type].name}! (${duplicatesThisTurn}/2 this turn)`);
    renderAll();
  } else if (encId === 'race_horse') {
    if (turnNum < 3) { logMsg(`🐎 Race Horse unlocks on Turn 3!`); return; }
    p.raceHorseStep = true;
    p.charges[encId]--;
    validMoves = getLegalMoves(r, c);
    logMsg(`🐎 Race Horse active! Make 2 Knight L-jumps this turn.`);
    renderAll();
  } else if (encId === 'stomp') {
    p.charges[encId]--;
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        if (!dr && !dc) continue;
        const nr = r + dr, nc = c + dc;
        const tr = nr + dr, tc = nc + dc;
        if (inBounds(nr, nc) && board[nr][nc] && !board[nr][nc].hiddenMine && inBounds(tr, tc) && !board[tr][tc]) {
          board[tr][tc] = board[nr][nc];
          board[nr][nc] = null;
        }
      }
    }
    logMsg(`💥 STOMP! Surrounding pieces thrown back 1 square!`);
    renderAll();
  } else if (encId === 'genghis') {
    const dirs = [[0,-1],[0,1],[0,-2],[-1,0],[1,0],[-2,0]];
    let spawned = 0;
    for (const [dr, dc] of dirs) {
      if (spawned >= 3) break;
      const nr = r + dr, nc = c + dc;
      if (inBounds(nr, nc) && !board[nr][nc]) {
        board[nr][nc] = makePiece(p.color, 'N');
        spawned++;
      }
    }
    p.charges[encId]--;
    logMsg(`🏹 GENGHIS K. NIGHT! Spawned ${spawned} allied cavalry!`);
    renderAll();
  } else if (encId === 'sandevistan') {
    p.charges[encId]--;
    p.sandiUses = (p.sandiUses || 0) + 1;
    if (p.sandiUses >= 3) {
      executeCyberpsychoRampage(r, c);
      return;
    }
    p.sandiActive = true;
    p.sandiSteps = 9;
    p.sandiCaps = 2;
    validMoves = getLegalMoves(r, c);
    logMsg(`⚡ SANDEVISTAN (${p.sandiUses}/3)! King+1 move, up to 2 non-Royal kills or 9 steps!`);
    renderAll();
  } else if (encId === 'amazon_enc') {
    p.charges[encId]--;
    board[r][c] = makePiece(p.color, 'AMAZON');
    validMoves = getLegalMoves(r, c);
    logMsg(`🦄 THE AMAZON AWAKENS!`);
    renderAll();
  } else if (encId === 'knight_pos') {
    p.buffs.knightPos = 3;
    p.charges[encId]--;
    validMoves = getLegalMoves(r, c);
    logMsg(`🐴 Knight Possession active for 3 turns!`);
    renderAll();
  } else if (encId === 'flamboyant') {
    p.buffs.flamboyant = 2;
    p.charges[encId]--;
    validMoves = getLegalMoves(r, c);
    logMsg(`💃 Flamboyant active! Bishop moves like a Queen for 2 turns.`);
    renderAll();
  } else if (encId === 'blessing') {
    pendingAction = { type: 'blessing', fr: r, fc: c };
    logMsg(`✨ Click an Ally (2nd-Life Shield) or Enemy non-Queen/Bishop (Turn 5+ 3D Sky Beam)!`);
    renderAll();
  } else if (encId === 'infinite_void') {
    executeInfiniteVoid(r, c);
  } else if (encId === 'gaslight') {
    p.shield = true;
    p.gaslit = true;
    p.charges[encId]--;
    logMsg(`🎭 GASLIGHT! Queen disguised as a Pawn with a 2nd-life decoy!`);
    renderAll();
  } else if (encId === 'rugpull') {
    executeRugpull(r, c);
  } else if (encId === 'yandere') {
    if (!isRoyalInCheck(p.color)) { logMsg(`🔪 Yandere only triggers while your Royal is in check!`); return; }
    const enemy = p.color === 'w' ? 'b' : 'w';
    let targetPos = null;
    for (let rr = 0; rr < 8; rr++) {
      for (let cc = 0; cc < 8; cc++) {
        const q = board[rr][cc];
        if (q && q.color === enemy && !isRoyal(q) && !isProtectedByBodyguard(rr, cc)) {
          targetPos = { r: rr, c: cc, p: q };
          break;
        }
      }
      if (targetPos) break;
    }
    if (!targetPos) { logMsg(`🔪 No non-Royal attacker to eliminate!`); return; }
    p.charges[encId]--;
    board[targetPos.r][targetPos.c] = p;
    board[r][c] = null;
    logMsg(`🔪 YANDERE! Queen teleported onto ${PIECE_META[targetPos.p.type].name} and eliminated it!`);
    endTurn();
  } else if (encId === 'chaffia') {
    executeChaffia(r, c);
  } else if (encId === 'anderiu_teyet') {
    executeAnderiuTeyet(r, c);
  } else if (encId === 'tidal_wave') {
    executeTidalWave(r, c);
  } else if (encId === 'aura_walk') {
    executeAuraWalk(r, c);
  }
}

/* ========================================================================
   CUSTOM SPECTACLE ENCHANTS
   ======================================================================== */
function executeCyberpsychoRampage(r, c) {
  let cr = r, cc = c;
  const p = board[cr][cc];
  logMsg(`⚡💀 CYBERPSYCHOSIS! Sandevistan overloaded — shooting trails everywhere & slashing enemies!`);
  for (let step = 0; step < 6; step++) {
    spawnSandiGhost(cr, cc, p);
    const dirs = [[-2,-1],[-2,1],[-1,-2],[-1,2],[1,-2],[1,2],[2,-1],[2,1],[-1,0],[1,0],[0,-1],[0,1]];
    const valid = dirs.map(([dr,dc]) => ({ r: cr + dr, c: cc + dc })).filter(sq => inBounds(sq.r, sq.c) && (!board[sq.r][sq.c] || (board[sq.r][sq.c].color !== p.color && !isRoyal(board[sq.r][sq.c]))));
    if (!valid.length) break;
    const next = valid[Math.floor(Math.random() * valid.length)];
    spawnSandiGhost(next.r, next.c, p);
    if (board[next.r][next.c]) logMsg(`⚡ Cyberpsycho slashed ${PIECE_META[board[next.r][next.c].type].name}!`);
    board[next.r][next.c] = p;
    board[cr][cc] = null;
    cr = next.r; cc = next.c;
  }
  logMsg(`💀 The Knight succumbed to Cyberpsychosis and flatlined!`);
  board[cr][cc] = null;
  endTurn();
}

function executeRugpull(r, c) {
  const p = board[r][c];
  p.charges.rugpull--;

  const wrap = document.getElementById('board-wrap');
  if (wrap) {
    const dispR = playerColor === 'w' ? r : 7 - r;
    const dispC = playerColor === 'w' ? c : 7 - c;
    const smoke = document.createElement('div');
    smoke.className = 'rugpull-smoke';
    smoke.style.top = `${(dispR + 0.5) * 12.5}%`;
    smoke.style.left = `${(dispC + 0.5) * 12.5}%`;
    wrap.appendChild(smoke);
    setTimeout(() => smoke.remove(), 1000);
  }

  triggerAreaExplosion(r, c, null);

  let royalPos = null;
  for (let rr = 0; rr < 8; rr++) {
    for (let cc = 0; cc < 8; cc++) {
      if (board[rr][cc] && board[rr][cc].color === p.color && isRoyal(board[rr][cc])) royalPos = { r: rr, c: cc };
    }
  }
  if (royalPos) {
    const adj = [];
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        if (!dr && !dc) continue;
        const nr = royalPos.r + dr, nc = royalPos.c + dc;
        if (inBounds(nr, nc) && !board[nr][nc]) adj.push({ r: nr, c: nc });
      }
    }
    if (adj.length > 0) {
      const dest = adj[Math.floor(Math.random() * adj.length)];
      board[dest.r][dest.c] = p;
      board[r][c] = null;
    }
  }
  logMsg(`📉💨 RUGPULL! Queen wiped out a 3x3 area and vanished in smoke next to her Royal!`);
  endTurn();
}

function executeAnderiuTeyet(r, c) {
  const p = board[r][c];
  p.charges.anderiu_teyet--;

  const wrap = document.getElementById('board-wrap');
  if (wrap) {
    const dispR = playerColor === 'w' ? r : 7 - r;
    const dispC = playerColor === 'w' ? c : 7 - c;
    const aura = document.createElement('div');
    aura.className = 'stinky-aura';
    aura.style.top = `${(dispR + 0.5) * 12.5}%`;
    aura.style.left = `${(dispC + 0.5) * 12.5}%`;
    wrap.appendChild(aura);
    setTimeout(() => aura.remove(), 1200);
  }

  triggerAreaExplosion(r, c, p.color);
  logMsg(`🤢💚 ANDERIU TEYET! Green stinky aura wiped out all surrounding enemy non-Royals!`);
  renderAll();
}

function executeTidalWave(r, c) {
  const p = board[r][c];
  p.charges.tidal_wave--;

  document.body.classList.remove('domain-blackout');
  void document.body.offsetWidth;
  document.body.classList.add('domain-blackout');
  setTimeout(() => document.body.classList.remove('domain-blackout'), 1900);

  const wrap = document.getElementById('board-wrap');
  if (wrap) {
    const dispR = playerColor === 'w' ? r : 7 - r;
    const dispC = playerColor === 'w' ? c : 7 - c;
    const ring = document.createElement('div');
    ring.className = 'tidal-ring';
    ring.style.top = `${(dispR + 0.5) * 12.5}%`;
    ring.style.left = `${(dispC + 0.5) * 12.5}%`;
    wrap.appendChild(ring);
    setTimeout(() => ring.remove(), 1900);
  }

  const targets = [];
  for (let rr = 0; rr < 8; rr++) {
    for (let cc = 0; cc < 8; cc++) {
      const q = board[rr][cc];
      if (!q || q.color === p.color || q.hiddenMine) continue;
      const dist = Math.max(Math.abs(rr - r), Math.abs(cc - c));
      if (dist <= 3) targets.push({ r: rr, c: cc, p: q, dist });
    }
  }
  targets.sort((a, b) => b.dist - a.dist);

  targets.forEach(t => {
    const val = PIECE_VALS[t.p.type] || 1;
    if (!isRoyal(t.p) && val <= 2 && !isProtectedByBodyguard(t.r, t.c)) {
      logMsg(`🌊 ${PIECE_META[t.p.type].name} drowned in the Tidal Wave!`);
      board[t.r][t.c] = null;
    } else {
      const dr = Math.sign(t.r - r);
      const dc = Math.sign(t.c - c);
      let nr = t.r, nc = t.c;
      for (let step = 0; step < 2; step++) {
        if (inBounds(nr + dr, nc + dc) && !board[nr + dr][nc + dc]) {
          nr += dr; nc += dc;
        }
      }
      if (nr !== t.r || nc !== t.c) {
        board[nr][nc] = t.p;
        board[t.r][t.c] = null;
      }
    }
  });
  logMsg(`🌊🌑 DOMAIN EXPANSION: TIDAL WAVE! Tsunami swept across the board!`);
  renderAll();
}

function executeAuraWalk(r, c) {
  const p = board[r][c];
  p.charges.aura_walk--;
  const fwd = p.color === 'w' ? -1 : 1;

  document.body.classList.remove('aura-vignette');
  void document.body.offsetWidth;
  document.body.classList.add('aura-vignette');
  setTimeout(() => document.body.classList.remove('aura-vignette'), 1750);

  let cr = r, cc = c;
  for (let step = 0; step < 3; step++) {
    const nr = cr + fwd;
    if (!inBounds(nr, cc) || board[nr][cc]) break;
    board[nr][cc] = p;
    board[cr][cc] = null;
    cr = nr;
    triggerAreaExplosion(cr, cc, p.color);
  }
  logMsg(`💀 +10,000 AURA WALK! Unbothered King forced adjacent enemies to self-destruct!`);
  endTurn();
}

function executeInfiniteVoid(r, c) {
  const p = board[r][c];
  p.charges.infinite_void--;

  const wrap = document.getElementById('board-wrap');
  if (wrap) {
    ['45deg', '-45deg'].forEach(ang => {
      const slash = document.createElement('div');
      slash.className = 'void-slash';
      slash.style.setProperty('--ang', ang);
      wrap.appendChild(slash);
      setTimeout(() => slash.remove(), 1000);
    });
  }

  let erased = 0;
  [[1,1],[1,-1],[-1,1],[-1,-1]].forEach(([dr, dc]) => {
    for (let s = 1; s < 8; s++) {
      const nr = r + dr * s, nc = c + dc * s;
      if (!inBounds(nr, nc)) break;
      const v = board[nr][nc];
      if (v && v.color !== p.color && !isRoyal(v) && !isProtectedByBodyguard(nr, nc)) {
        board[nr][nc] = null;
        erased++;
      }
    }
  });
  logMsg(`🌌 DOMAIN EXPANSION: INFINITE VOID! Erased ${erased} diagonal enemies!`);
  renderAll();
}

function executeBerlinWall(r, c) {
  const p = board[r][c];
  const fwd = p.color === 'w' ? -1 : 1;
  const cols = [c - 1, c, c + 1].filter(col => col >= 0 && col < 8);
  board[r][c] = null;

  cols.forEach(col => {
    for (let row = r + fwd; row >= 0 && row < 8; row += fwd) {
      const v = board[row][col];
      if (!v) continue;
      if (isRoyal(v)) {
        const side = col < 4 ? col + 1 : col - 1;
        if (inBounds(row, side) && !board[row][side]) {
          board[row][side] = v;
          board[row][col] = null;
        }
      } else if (!isProtectedByBodyguard(row, col)) {
        board[row][col] = null;
      }
    }
  });
  logMsg(`🗿🧱 BERLIN WALL! Stone Rooks launched forward and flattened the lanes!`);
  endTurn();
}

function executeChaffia(r, c) {
  let cr = r, cc = c;
  const p = board[cr][cc];
  p.charges.chaffia--;
  logMsg(`🗡️ 8:35 PM — CHAFFIA ARRIVED! Split-personality rampage!`);
  for (let step = 0; step < 5; step++) {
    const dirs = [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]];
    const valid = dirs.map(([dr,dc]) => ({ r: cr + dr, c: cc + dc })).filter(sq => inBounds(sq.r, sq.c));
    if (!valid.length) break;
    const next = valid[Math.floor(Math.random() * valid.length)];
    const victim = board[next.r][next.c];
    if (victim) {
      if (isRoyal(victim)) {
        board[next.r][next.c] = p;
        board[cr][cc] = null;
        handleMatchEnd(victim.color !== playerColor);
        return;
      }
      logMsg(`🗡️ Chaffia slaughtered ${PIECE_META[victim.type].name}!`);
    }
    board[next.r][next.c] = p;
    board[cr][cc] = null;
    cr = next.r; cc = next.c;
  }
  endTurn();
}

/* ========================================================================
   TARGETED ABILITY HANDLERS
   ======================================================================== */
function isTargetValid(r, c) {
  if (!pendingAction) return false;
  const t = board[r][c];
  if (pendingAction.type === 'summon') {
    const ownRows = playerColor === 'w' ? [3, 4, 5, 6, 7] : [0, 1, 2, 3, 4];
    return !t && ownRows.includes(r);
  }
  if (pendingAction.type === 'bomberman') return t && t.color !== playerColor && !isRoyal(t) && !t.hiddenMine;
  if (pendingAction.type === 'mystery_box') return t && t.color === playerColor && !isRoyal(t);
  if (pendingAction.type === 'oh_a_dollar') return !t;
  if (pendingAction.type === 'swap') {
    const { fr, fc } = pendingAction;
    if (!t || (r === fr && c === fc) || isRoyal(t) || t.hiddenMine || isProtectedByBodyguard(r, c)) return false;
    const adj = Math.abs(r - fr) <= 1 && Math.abs(c - fc) <= 1;
    const inAtk = getPseudoMoves(fr, fc, true).some(m => m.r === r && m.c === c);
    return adj || inAtk;
  }
  if (pendingAction.type === 'en_pass_salt') {
    const { fr, fc } = pendingAction;
    return t && t.color !== playerColor && !isRoyal(t) && !isProtectedByBodyguard(r, c) && Math.abs(r - fr) <= 1 && Math.abs(c - fc) <= 1;
  }
  if (pendingAction.type === 'castle_castle') {
    const { fr, fc } = pendingAction;
    return t && t.color === playerColor && isRoyal(t) && (r === fr || c === fc);
  }
  if (pendingAction.type === 'blessing') {
    if (!t || t.hiddenMine) return false;
    if (t.color === playerColor) return true;
    return turnNum >= 5 && !isRoyal(t) && t.type !== 'Q' && t.type !== 'B' && !isProtectedByBodyguard(r, c);
  }
  return false;
}

function handlePendingTarget(r, c) {
  if (!isTargetValid(r, c)) {
    pendingAction = null;
    logMsg('❌ Cancelled targeting.');
    renderAll();
    return;
  }
  const act = pendingAction;
  pendingAction = null;

  if (act.type === 'summon') {
    const summoned = makePiece(playerColor, act.pieceType);
    if (act.pieceType === 'AMAZON') summoned.summonCapsLeft = 3;
    board[r][c] = summoned;
    playerCharges.summon--;
    logMsg(`🌀 Summoned ${PIECE_META[act.pieceType].name}!`);
    renderAll();
  } else if (act.type === 'bomberman') {
    board[r][c].bombed = true;
    board[r][c].bombedBy = playerColor;
    playerCharges.bomberman--;
    logMsg(`💣 Planted a bomb on ${PIECE_META[board[r][c].type].name}!`);
    renderAll();
  } else if (act.type === 'mystery_box') {
    board[r][c] = makePiece(playerColor, 'MBOX');
    playerCharges.mystery_box--;
    logMsg(`🎁 Transformed piece into a Mystery Box!`);
    renderAll();
  } else if (act.type === 'oh_a_dollar') {
    dollarDrops.push({ r, c, owner: playerColor, turnsLeft: 5 });
    playerCharges.oh_a_dollar--;
    logMsg(`💵 Dropped 10 Gelo on the board! Implodes enemy's best piece in 5 turns if unclaimed!`);
    renderAll();
  } else if (act.type === 'swap') {
    const p1 = board[act.fr][act.fc];
    board[act.fr][act.fc] = board[r][c];
    board[r][c] = p1;
    p1.charges[act.encId]--;
    logMsg(`🔄 Swapped positions with ${PIECE_META[board[act.fr][act.fc].type].name}!`);
    endTurn();
  } else if (act.type === 'en_pass_salt') {
    const p = board[act.fr][act.fc];
    const v = board[r][c];
    board[r][c] = p;
    board[act.fr][act.fc] = null;
    p.charges.en_pass_salt--;
    logMsg(`🧂 En, Pass the salt! Captured ${PIECE_META[v.type].name}!`);
    endTurn();
  } else if (act.type === 'castle_castle') {
    const rook = board[act.fr][act.fc];
    const royal = board[r][c];
    board[r][c] = rook;
    board[act.fr][act.fc] = royal;
    rook.charges.castle_castle--;
    logMsg(`🏰 Castle, Castle, Castle! Swapped Rook & Royal!`);
    endTurn();
  } else if (act.type === 'blessing') {
    const bishop = board[act.fr][act.fc];
    const target = board[r][c];
    bishop.charges.blessing--;
    if (target.color === playerColor) {
      target.shield = true;
      logMsg(`✨ Blessed ${PIECE_META[target.type].name} with a 2nd-Life Shield!`);
      renderAll();
    } else {
      const wrap = document.getElementById('board-wrap');
      const dispC = playerColor === 'w' ? c : 7 - c;
      const beam = document.createElement('div');
      beam.className = 'sky-beam';
      beam.style.left = `${dispC * 12.5}%`;
      wrap.appendChild(beam);
      setTimeout(() => beam.remove(), 900);
      logMsg(`⚡ 3D ORBITAL SKY BEAM obliterated ${PIECE_META[target.type].name}!`);
      board[r][c] = null;
      endTurn();
    }
  }
}

/* ========================================================================
   BOT AI
   ======================================================================== */
function runBotTurn() {
  if (gameOver || turnColor === playerColor) return;
  const bot = BOTS[currentBot];

  if (Math.random() < bot.abilChance && tryBotUseAbility()) {
    if (gameOver) return;
  }

  const allMoves = [];
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = board[r][c];
      if (p && p.color === turnColor && p.frozen <= 0) {
        getLegalMoves(r, c).forEach(m => {
          let score = Math.random() * 2;
          if (m.cap && board[m.r][m.c]) score += (PIECE_VALS[board[m.r][m.c].type] || 1) * 10;
          if (dollarDrops.some(d => d.r === m.r && d.c === m.c)) score += 12;
          allMoves.push({ fr: r, fc: c, move: m, score });
        });
      }
    }
  }

  if (allMoves.length === 0) {
    handleMatchEnd(true);
    return;
  }

  allMoves.sort((a, b) => b.score - a.score);
  const pickPool = currentBot === 'easer' ? allMoves : allMoves.slice(0, currentBot === 'norem' ? 4 : 2);
  const chosen = pickPool[Math.floor(Math.random() * pickPool.length)];
  executeMove(chosen.fr, chosen.fc, chosen.move);
}

function tryBotUseAbility() {
  const bColor = turnColor;
  if ((botCharges.did_you_see_that || 0) > 0 && Math.random() < 0.4) {
    executeDidYouSeeThat(bColor);
    return true;
  }
  if ((botCharges.lobotomy || 0) > 0 && turnNum >= 4 && Math.random() < 0.35) {
    executeLobotomy(bColor);
    return true;
  }
  if ((botCharges.tsar || 0) > 0 && isRoyalInCheck(bColor)) {
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const p = board[r][c];
        if (p && p.color === bColor && p.type === 'K') {
          p.type = 'TSAR'; p.shield = true; botCharges.tsar--;
          logMsg(`🔩 ${BOTS[currentBot].name} transformed King into Tsar!`);
          return true;
        }
      }
    }
  }
  if ((botCharges.summon || 0) > 0 && Math.random() < 0.45) {
    const ownRows = bColor === 'w' ? [3,4,5,6,7] : [0,1,2,3,4];
    const empties = [];
    ownRows.forEach(r => { for (let c = 0; c < 8; c++) if (!board[r][c]) empties.push({ r, c }); });
    if (empties.length > 0) {
      const spot = empties[Math.floor(Math.random() * empties.length)];
      const pool = turnNum >= 3 ? ['Q', 'R', 'PONY', 'GUARD', 'AMAZON'] : ['R', 'N', 'B', 'PONY'];
      const pick = pool[Math.floor(Math.random() * pool.length)];
      const sum = makePiece(bColor, pick);
      if (pick === 'AMAZON') sum.summonCapsLeft = 3;
      board[spot.r][spot.c] = sum;
      botCharges.summon--;
      logMsg(`🌀 ${BOTS[currentBot].name} summoned ${PIECE_META[pick].name}!`);
      return true;
    }
  }
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = board[r][c];
      if (!p || p.color !== bColor || p.frozen > 0) continue;
      if ((p.charges.duplicate || 0) > 0 && duplicatesThisTurn < 2) {
        const sides = [[0,-1],[0,1],[-1,0],[1,0]].map(([dr,dc]) => ({ r: r+dr, c: c+dc })).filter(s => inBounds(s.r, s.c) && !board[s.r][s.c]);
        if (sides.length > 0) {
          board[sides[0].r][sides[0].c] = makePiece(bColor, p.type === 'PONY' ? 'PONY' : 'N');
          p.charges.duplicate--;
          duplicatesThisTurn++;
          logMsg(`🐎 ${BOTS[currentBot].name} used Duplicate!`);
          return true;
        }
      }
      if ((p.charges.genghis || 0) > 0) {
        let spawned = 0;
        [[0,-1],[0,1],[-1,0],[1,0]].forEach(([dr,dc]) => {
          if (spawned < 3 && inBounds(r+dr, c+dc) && !board[r+dr][c+dc]) {
            board[r+dr][c+dc] = makePiece(bColor, 'N');
            spawned++;
          }
        });
        if (spawned > 0) {
          p.charges.genghis--;
          logMsg(`🏹 ${BOTS[currentBot].name} unleashed Genghis K. Night!`);
          return true;
        }
      }
      if ((p.charges.anderiu_teyet || 0) > 0) {
        executeAnderiuTeyet(r, c);
        return true;
      }
    }
  }
  return false;
}

/* ========================================================================
   RENDERING, INVENTORY & GACHA SHOP
   ======================================================================== */
function isSquareFoggedForPlayer(r, c) {
  const enemy = playerColor === 'w' ? 'b' : 'w';
  if (!hasEnchant(enemy, 'B', 'fow')) return false;
  let playerHasQueen = false;
  for (let rr = 0; rr < 8; rr++) {
    for (let cc = 0; cc < 8; cc++) {
      const q = board[rr][cc];
      if (q && q.color === playerColor && (q.type === 'Q' || q.type === 'AMAZON')) playerHasQueen = true;
    }
  }
  if (playerHasQueen) return false;
  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      const nr = r + dr, nc = c + dc;
      if (inBounds(nr, nc) && board[nr][nc] && board[nr][nc].color === playerColor) return false;
    }
  }
  return true;
}

function renderAll() {
  renderBoard();
  renderArrows();
  renderHudAbilities();
  const ti = document.getElementById('turn-indicator');
  if (ti) ti.textContent = gameOver ? 'Match Over' : `${turnColor === 'w' ? 'White' : 'Black'}'s Turn (T${turnNum})`;
  const tb = document.getElementById('target-banner');
  if (tb) tb.textContent = pendingAction ? '🎯 Select Target...' : '';
}

function renderBoard() {
  const bEl = document.getElementById('board');
  if (!bEl) return;
  bEl.innerHTML = '';
  const checkPos = isRoyalInCheck(turnColor);

  for (let dr = 0; dr < 8; dr++) {
    for (let dc = 0; dc < 8; dc++) {
      const r = playerColor === 'w' ? dr : 7 - dr;
      const c = playerColor === 'w' ? dc : 7 - dc;
      const sq = document.createElement('div');
      sq.className = `sq ${(r + c) % 2 === 0 ? 'light' : 'dark'}`;
      if (selectedSq && selectedSq.r === r && selectedSq.c === c) sq.classList.add('selected');

      const mv = validMoves.find(m => m.r === r && m.c === c);
      if (mv) sq.classList.add(mv.cap ? 'valid-cap' : 'valid-move');
      if (isTargetValid(r, c)) sq.classList.add('targetable');
      if (checkPos && checkPos.r === r && checkPos.c === c) sq.classList.add('in-check');
      if (isSquareFoggedForPlayer(r, c)) sq.classList.add('fogged');

      const p = board[r][c];
      if (p && !p.hiddenMine) {
        if (p.frozen > 0) sq.classList.add('frozen');
        const sp = document.createElement('span');
        sp.className = `piece ${p.color === 'w' ? 'white' : 'black'}${p.lobotomized ? ' lobotomized' : ''}`;
        if (p.lobotomized) sp.textContent = '🤡';
        else if (p.gaslit && p.color !== playerColor) sp.textContent = PIECE_META.P[p.color];
        else sp.textContent = PIECE_META[p.type][p.color];
        sq.appendChild(sp);

        if (p.shield && (!p.gaslit || p.color === playerColor)) {
          const ring = document.createElement('div');
          ring.className = 'shield-ring';
          sq.appendChild(ring);
        }
      }

      const dDrop = dollarDrops.find(d => d.r === r && d.c === c);
      if (dDrop) {
        const db = document.createElement('div');
        db.className = 'dollar-bait';
        db.innerHTML = `<span>💵</span><small>${dDrop.turnsLeft}t</small>`;
        sq.appendChild(db);
      }

      sq.onclick = () => onSquareClick(r, c);
      bEl.appendChild(sq);
    }
  }
}

function renderHudAbilities() {
  const boxEl = document.getElementById('hud-box-abils');
  const encEl = document.getElementById('hud-piece-enchants');
  if (!boxEl || !encEl) return;

  boxEl.innerHTML = '';
  const uniqueBox = [...new Set(save.equippedBox || [])];
  if (uniqueBox.length === 0) {
    boxEl.innerHTML = `<div style="font-size:0.72rem; color:var(--muted);">No Box abilities equipped.</div>`;
  } else {
    uniqueBox.forEach(id => {
      const def = BOX_CATALOG[id];
      if (!def) return;
      const left = playerCharges[id] || 0;
      const btn = document.createElement('button');
      btn.className = `abil-btn r-${def.rarity}`;
      btn.disabled = gameOver || turnColor !== playerColor || left <= 0;
      btn.innerHTML = `<span>${def.icon} ${def.name}</span><strong>${left}x</strong>`;
      btn.onclick = () => triggerBoxAbility(id);
      boxEl.appendChild(btn);
    });
  }

  encEl.innerHTML = '';
  if (!selectedSq) {
    encEl.innerHTML = `<div style="font-size:0.72rem; color:var(--muted);">Select a piece on the board to cast its enchants.</div>`;
    return;
  }
  const p = board[selectedSq.r][selectedSq.c];
  if (!p || p.color !== playerColor) return;
  const eq = [...new Set(save.equippedEnchants[p.baseType] || [])];
  if (eq.length === 0) {
    encEl.innerHTML = `<div style="font-size:0.72rem; color:var(--muted);">No enchants on ${PIECE_META[p.baseType].name}.</div>`;
    return;
  }
  eq.forEach(id => {
    const def = ENCHANT_CATALOG.find(e => e.id === id);
    if (!def) return;
    const btn = document.createElement('button');
    btn.className = `abil-btn r-${def.rarity}`;
    if (def.passive) {
      btn.disabled = true;
      btn.innerHTML = `<span>✨ ${def.name}</span><strong>PASSIVE</strong>`;
    } else {
      const left = p.charges[id] || 0;
      btn.disabled = gameOver || turnColor !== playerColor || left <= 0;
      btn.innerHTML = `<span>✨ ${def.name}</span><strong>${left}x</strong>`;
      btn.onclick = () => triggerPieceEnchant(id);
    }
    encEl.appendChild(btn);
  });
}

function switchView(v) {
  ['play', 'inv', 'shop'].forEach(k => {
    document.getElementById(`view-${k}`)?.classList.toggle('active', k === v);
    document.getElementById(`tab-${k}`)?.classList.toggle('active-tab', k === v);
    document.getElementById(`mtab-${k}`)?.classList.toggle('active-tab', k === v);
  });
  if (v === 'inv') renderInventoryView();
  if (v === 'shop') updateShopUI();
}

function selectBot(botKey) {
  currentBot = botKey;
  ['easer', 'norem', 'harrid'].forEach(k => {
    document.getElementById(`bot-${k}`)?.classList.toggle('active-tab', k === botKey);
  });
  startNewGame();
}

function renderInventoryView() {
  document.getElementById('box-slot-count').textContent = `${save.equippedBox.length}/${save.boxSlots}`;
  const eqBar = document.getElementById('eq-box-bar');
  eqBar.innerHTML = '';
  save.equippedBox.forEach((id, idx) => {
    const def = BOX_CATALOG[id];
    if (!def) return;
    const b = document.createElement('button');
    b.className = `r-${def.rarity}`;
    b.textContent = `${def.icon} ${def.name} ✕`;
    b.onclick = () => { save.equippedBox.splice(idx, 1); commitSave(); renderInventoryView(); };
    eqBar.appendChild(b);
  });

  const boxList = document.getElementById('inv-box-list');
  boxList.innerHTML = '';
  let undiscoveredBox = 0;
  Object.values(BOX_CATALOG).forEach(def => {
    const owned = save.ownedBox[def.id] || 0;
    if (owned <= 0) { undiscoveredBox++; return; }
    const eqCount = save.equippedBox.filter(x => x === def.id).length;
    const row = document.createElement('div');
    row.style.cssText = 'display:flex; justify-content:space-between; align-items:center; gap:6px; padding:7px; background:var(--panel-alt); border-radius:8px; border-left:3px solid;';
    row.className = `r-${def.rarity}`;
    row.innerHTML = `
      <div style="flex:1; min-width:0;">
        <div style="font-weight:700; font-size:0.8rem; color:var(--text);">${def.icon} ${def.name} <span class="pill r-${def.rarity}">${def.rarity}</span></div>
        <div style="font-size:0.7rem; color:var(--muted);">${def.desc}</div>
        <div style="font-size:0.68rem; color:var(--gold);">Owned: ${owned} • Equipped: ${eqCount}</div>
      </div>
      <div style="display:flex; flex-direction:column; gap:4px;">
        <button ${eqCount >= owned || save.equippedBox.length >= save.boxSlots ? 'disabled' : ''} onclick="equipBoxItem('${def.id}')">Equip</button>
        ${owned > 1 ? `<button class="gold-btn" onclick="sellDuplicateBox('${def.id}')">💰 +${def.sell}</button>` : ''}
      </div>`;
    boxList.appendChild(row);
  });
  if (undiscoveredBox > 0) {
    boxList.innerHTML += `<div class="mystery-footer">❓ ${undiscoveredBox} Undiscovered Box Abilities hidden in Mystery Boxes...</div>`;
  }

  const pSel = document.getElementById('piece-selector');
  pSel.innerHTML = '';
  ['P', 'R', 'N', 'B', 'Q', 'K'].forEach(pt => {
    const btn = document.createElement('button');
    btn.className = selectedInvPiece === pt ? 'active-tab' : '';
    btn.textContent = `${PIECE_META[pt].w} ${PIECE_META[pt].name}`;
    btn.onclick = () => { selectedInvPiece = pt; renderInventoryView(); };
    pSel.appendChild(btn);
  });

  const maxSlots = save.pieceSlots[selectedInvPiece] || 2;
  const eqEnc = save.equippedEnchants[selectedInvPiece] || [];
  document.getElementById('piece-slot-info').textContent = `${PIECE_META[selectedInvPiece].name} Slots: ${eqEnc.length}/${maxSlots}`;
  document.getElementById('stretch-piece-btn').disabled = maxSlots >= 6;

  const eqEncBar = document.getElementById('eq-enchant-bar');
  eqEncBar.innerHTML = '';
  eqEnc.forEach((id, idx) => {
    const def = ENCHANT_CATALOG.find(e => e.id === id);
    if (!def) return;
    const b = document.createElement('button');
    b.className = `r-${def.rarity}`;
    b.textContent = `✨ ${def.name} ✕`;
    b.onclick = () => { eqEnc.splice(idx, 1); commitSave(); renderInventoryView(); };
    eqEncBar.appendChild(b);
  });

  const encList = document.getElementById('inv-enchant-list');
  encList.innerHTML = '';
  let undiscoveredEnc = 0;
  ENCHANT_CATALOG.filter(e => e.piece === selectedInvPiece).forEach(def => {
    const owned = save.ownedEnchants[def.id] || 0;
    if (owned <= 0) { undiscoveredEnc++; return; }
    const eqCount = eqEnc.filter(x => x === def.id).length;
    const row = document.createElement('div');
    row.style.cssText = 'display:flex; justify-content:space-between; align-items:center; gap:6px; padding:7px; background:var(--panel-alt); border-radius:8px; border-left:3px solid;';
    row.className = `r-${def.rarity}`;
    row.innerHTML = `
      <div style="flex:1; min-width:0;">
        <div style="font-weight:700; font-size:0.8rem; color:var(--text);">✨ ${def.name} <span class="pill r-${def.rarity}">${def.rarity}</span></div>
        <div style="font-size:0.7rem; color:var(--muted);">${def.desc}</div>
        <div style="font-size:0.68rem; color:var(--gold);">Owned: ${owned} • Equipped: ${eqCount}</div>
      </div>
      <div style="display:flex; flex-direction:column; gap:4px;">
        <button ${eqCount >= owned || eqEnc.length >= maxSlots ? 'disabled' : ''} onclick="equipEnchantItem('${def.id}')">Equip</button>
        ${owned > 1 ? `<button class="gold-btn" onclick="sellDuplicateEnchant('${def.id}')">💰 +${def.sell}</button>` : ''}
      </div>`;
    encList.appendChild(row);
  });
  if (undiscoveredEnc > 0) {
    encList.innerHTML += `<div class="mystery-footer">❓ ${undiscoveredEnc} Undiscovered ${PIECE_META[selectedInvPiece].name} Enchants hidden in the Enchantment Tome...</div>`;
  }
}

function equipBoxItem(id) {
  if (save.equippedBox.length >= save.boxSlots) return;
  save.equippedBox.push(id);
  commitSave();
  renderInventoryView();
}

function sellDuplicateBox(id) {
  if ((save.ownedBox[id] || 0) <= 1) return;
  save.ownedBox[id]--;
  if (save.equippedBox.filter(x => x === id).length > save.ownedBox[id]) {
    const idx = save.equippedBox.lastIndexOf(id);
    if (idx >= 0) save.equippedBox.splice(idx, 1);
  }
  save.gelo += BOX_CATALOG[id].sell;
  commitSave();
  renderInventoryView();
}

function equipEnchantItem(id) {
  const eq = save.equippedEnchants[selectedInvPiece];
  if (eq.length >= save.pieceSlots[selectedInvPiece]) return;
  eq.push(id);
  commitSave();
  renderInventoryView();
}

function sellDuplicateEnchant(id) {
  const def = ENCHANT_CATALOG.find(e => e.id === id);
  if (!def || (save.ownedEnchants[id] || 0) <= 1) return;
  save.ownedEnchants[id]--;
  const eq = save.equippedEnchants[def.piece];
  if (eq.filter(x => x === id).length > save.ownedEnchants[id]) {
    const idx = eq.lastIndexOf(id);
    if (idx >= 0) eq.splice(idx, 1);
  }
  save.gelo += def.sell;
  commitSave();
  renderInventoryView();
}

function stretchBox() {
  if (save.gelo < 500 || save.boxSlots >= 4) return;
  save.gelo -= 500;
  save.boxSlots++;
  commitSave();
  renderInventoryView();
}

function stretchSelectedPiece() {
  if (save.gelo < 500 || save.pieceSlots[selectedInvPiece] >= 6) return;
  save.gelo -= 500;
  save.pieceSlots[selectedInvPiece]++;
  commitSave();
  renderInventoryView();
}

function adjBoost(type, delta) {
  if (type === 'box') boxBoosts = Math.max(0, Math.min(5, boxBoosts + delta));
  else enchantBoosts = Math.max(0, Math.min(2, enchantBoosts + delta));
  updateShopUI();
}

function updateShopUI() {
  document.getElementById('box-boost-num').textContent = boxBoosts;
  document.getElementById('box-cost').textContent = 100 + boxBoosts * 100;
  document.getElementById('ench-boost-num').textContent = enchantBoosts;
  document.getElementById('ench-cost').textContent = 300 + enchantBoosts * 300;
  updatePityUI();
}

function rollRarity(boosts, minIdx = 0) {
  const weights = RARITIES.map((r, idx) => idx < minIdx ? 0 : r.weight * Math.pow(1.45, idx * boosts * 0.45));
  const total = weights.reduce((a, b) => a + b, 0);
  let roll = Math.random() * total;
  for (let i = 0; i < RARITIES.length; i++) {
    roll -= weights[i];
    if (roll <= 0) return RARITIES[i].name;
  }
  return RARITIES[minIdx].name;
}

function rollGacha(type) {
  const cost = type === 'box' ? 100 + boxBoosts * 100 : 300 + enchantBoosts * 300;
  if (save.gelo < cost) return;
  save.gelo -= cost;

  if (type === 'box') {
    const pityTriggered = save.pityBox >= 2;
    const rarity = rollRarity(boxBoosts, pityTriggered ? 1 : 0);
    let pool = Object.values(BOX_CATALOG).filter(b => b.rarity === rarity && (!pityTriggered || b.id !== 'tsar'));
    if (!pool.length) pool = Object.values(BOX_CATALOG).filter(b => b.id !== 'tsar');
    const unowned = pool.filter(b => !(save.ownedBox[b.id] > 0));
    const pick = (unowned.length ? unowned : pool)[Math.floor(Math.random() * (unowned.length || pool.length))];

    save.ownedBox[pick.id] = (save.ownedBox[pick.id] || 0) + 1;
    save.pityBox = pick.rarity === 'Common' ? save.pityBox + 1 : 0;
    commitSave();
    showGachaPopup(pick.rarity, pick.icon, pick.name, 'Box Ability', pick.desc);
  } else {
    const pityTriggered = save.pityEnchant >= 3;
    const rarity = rollRarity(enchantBoosts, pityTriggered ? 2 : 0);
    let pool = ENCHANT_CATALOG.filter(e => e.rarity === rarity);
    if (!pool.length) pool = ENCHANT_CATALOG;
    const unowned = pool.filter(e => !(save.ownedEnchants[e.id] > 0));
    const pick = (unowned.length ? unowned : pool)[Math.floor(Math.random() * (unowned.length || pool.length))];

    save.ownedEnchants[pick.id] = (save.ownedEnchants[pick.id] || 0) + 1;
    save.pityEnchant = pick.rarity === 'Common' ? save.pityEnchant + 1 : 0;
    commitSave();
    showGachaPopup(pick.rarity, PIECE_META[pick.piece].w, pick.name, `${PIECE_META[pick.piece].name} Enchant`, pick.desc);
  }
}

function showGachaPopup(rarity, icon, name, target, desc) {
  const modal = document.getElementById('gacha-modal');
  const card = document.getElementById('gacha-card');
  const rObj = RARITIES.find(r => r.name === rarity) || RARITIES[0];
  card.className = `gacha-card drop-${rarity}`;
  card.style.borderColor = rObj.color;
  document.getElementById('gacha-rarity').textContent = rarity.toUpperCase();
  document.getElementById('gacha-rarity').className = `r-${rarity}`;
  document.getElementById('gacha-icon').textContent = icon;
  document.getElementById('gacha-name').textContent = name;
  document.getElementById('gacha-target').textContent = target;
  document.getElementById('gacha-desc').textContent = desc;
  modal.classList.add('open');
}

function closeGacha() {
  document.getElementById('gacha-modal').classList.remove('open');
}

function openPiecePicker(title, pieceTypes, cb) {
  const modal = document.getElementById('picker-modal');
  document.getElementById('picker-title').textContent = title;
  const grid = document.getElementById('picker-grid');
  grid.innerHTML = '';
  pieceTypes.forEach(pt => {
    const btn = document.createElement('button');
    btn.style.padding = '10px';
    btn.innerHTML = `<div style="font-size:1.5rem;">${PIECE_META[pt][playerColor]}</div><div style="font-size:0.72rem;">${PIECE_META[pt].name}</div>`;
    btn.onclick = () => { modal.classList.remove('open'); cb(pt); };
    grid.appendChild(btn);
  });
  modal.classList.add('open');
}

function grantDebugGelo() {
  save.gelo += 500;
  commitSave();
}

function resetSave() {
  localStorage.removeItem('illess_save_v5');
  save = structuredClone(DEFAULT_SAVE);
  commitSave();
  renderInventoryView();
  startNewGame();
}

/* ========================================================================
   BOOT
   ======================================================================== */
commitSave();
applyUiMode();
initArrowListeners();
startNewGame();
