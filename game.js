# game.js

/* ========================================================================
   ILLESS — CORE ENGINE, BOT AI, ARROWS, GACHA & RENDERING (game.js)
   ======================================================================== */
let currentBot = 'easer';let playerColor = 'w';let botColor = 'b';let board = [];let turn = 'w';let turnNum = 1;let duplicatesUsedThisTurn = 0;
let selected = null;let validMoves = [];let targetMode = null;let historyStack = [];
let playerBoxUses = {};let botBoxUses = {};let botEnchants = { P: [], R: [], N: [], B: [], Q: [], K: [] };
let activeMines = []; // { r, c, ownerColor }let activeDollars = []; // { r, c, ownerColor, turnsLeft }let confusionTurns = 0;let confusionMap = {};let extraTurnsLeft = 0;let fallenAllies = { w: [], b: [] };
let invSelectedPiece = 'N';let gachaBoosts = { box: 0, enchant: 0 };let gameOverFlag = false;
let arrows = [];let arrowDrawMode = false;let arrowDragStart = null;
const isRoyal = p => p && (p.type === 'K' || p.type === 'TSAR');const inBounds = (r, c) => r >= 0 && r < 8 && c >= 0 && c < 8;const KNIGHT_DELTAS = [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]];const ORTHO_DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];const DIAG_DIRS = [[1, 1], [1, -1], [-1, 1], [-1, -1]];const ALL_DIRS = [...ORTHO_DIRS, ...DIAG_DIRS];const PIECE_VALS = { P: 1, N: 3, B: 3, R: 5, Q: 9, K: 1000, PONY: 5, TSAR: 1000, GUARD: 6, AMAZON: 12, MBOX: 4, WAVE: 0, SROOK: 5 };
function logMsg(msg) {
  const box = document.getElementById('match-log');
  const div = document.createElement('div');
  div.innerHTML = msg;
  box.prepend(div);
}
function recordFallen(p) {
  if (!p || isRoyal(p) || p.type === 'MBOX' || p.type === 'SROOK') return;
  fallenAllies[p.color].push({ type: p.type, baseType: p.baseType });
}
function isProtectedByBodyguard(r, c, bState = board) {
  const p = bState[r][c];
  if (!p || p.type !== 'P') return false;
  const enchList = p.color === playerColor ? (save.equippedEnchants.K || []) : (botEnchants.K || []);
  if (!enchList.includes('bodyguard')) return false;
  for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
    if (!dr && !dc) continue;
    const nr = r + dr, nc = c + dc;
    if (inBounds(nr, nc) && bState[nr][nc]?.color === p.color && isRoyal(bState[nr][nc])) return true;
  }
  return false;
}
function rollConfusionMap() {
  const pool = ['P', 'R', 'N', 'B', 'Q', 'PONY', 'GUARD'];
  ['P', 'R', 'N', 'B', 'Q', 'PONY', 'GUARD', 'AMAZON'].forEach(k => {
    confusionMap[k] = pool[Math.floor(Math.random() * pool.length)];
  });
}
function makePiece(type, color, baseType = null) {
  const bType = baseType || type;
  const enchList = color === playerColor ? (save.equippedEnchants[bType] || []) : (botEnchants[bType] || []);
  const charges = {};
  enchList.forEach(eid => {
    const def = ENCHANT_CATALOG.find(e => e.id === eid);
    if (def && !def.passive) charges[eid] = (charges[eid] || 0) + def.uses;
  });
  return {
    type: (bType === 'N' && enchList.includes('pony_enc')) ? 'PONY' : type,
    baseType: bType,
    color,
    shield: false,
    bombed: false,
    tsarIronGuard: false,
    gaslit: false,
    mainCharacter: false,
    lobotomized: false,
    frozenTurns: 0,
    charges,
    ponTurns: 0,
    knightPosTurns: 0,
    flamboyantTurns: 0,
    sandiUsesOnPiece: 0,
    sandiSteps: 0,
    sandiCaps: 0,
    raceHorseActive: false,
    stompActive: false,
    summonCapsLeft: null
  };
}
function generateBotLoadout() {
  const cfg = BOTS[currentBot];
  botEnchants = { P: [], R: [], N: [], B: [], Q: [], K: [] };
  const pool = ENCHANT_CATALOG.filter(e => !e.id.startsWith('swap_') && RARITIES.findIndex(r => r.name === e.rarity) <= cfg.maxRarityIdx);
  const count = currentBot === 'easer' ? 1 : currentBot === 'norem' ? 2 : 4;
  const chosen = [];
  for (let i = 0; i < count; i++) {
    const pick = pool[Math.floor(Math.random() * pool.length)];
    if (pick && botEnchants[pick.piece].length < 2) {
      botEnchants[pick.piece].push(pick.id);
      chosen.push(pick.name);
    }
  }
  const boxPool = Object.values(BOX_CATALOG).filter(b => b.id !== 'undo' && RARITIES.findIndex(r => r.name === b.rarity) <= cfg.maxRarityIdx);
  const bPick = boxPool[Math.floor(Math.random() * boxPool.length)];
  botBoxUses = bPick ? { [bPick.id]: bPick.uses } : {};
  document.getElementById('bot-loadout-info').textContent =
    `Bot (${cfg.elo} Elo): Box [${bPick ? bPick.name : 'None'}] | Enchants [${chosen.join(', ') || 'None'}]`;
}
function togglePlayerColor() {
  playerColor = playerColor === 'w' ? 'b' : 'w';
  botColor = playerColor === 'w' ? 'b' : 'w';
  document.getElementById('side-toggle-btn').textContent = playerColor === 'w' ? '⚪ White' : '⚫ Black';
  startNewGame();
}
function startNewGame() {
  generateBotLoadout();
  board = Array.from({ length: 8 }, () => Array(8).fill(null));
  const back = ['R', 'N', 'B', 'Q', 'K', 'B', 'N', 'R'];
  for (let c = 0; c < 8; c++) {
    board[0][c] = makePiece(back[c], 'b');
    board[1][c] = makePiece('P', 'b');
    board[6][c] = makePiece('P', 'w');
    board[7][c] = makePiece(back[c], 'w');
  }
  turn = 'w';
  turnNum = 1;
  duplicatesUsedThisTurn = 0;
  activeMines = [];
  activeDollars = [];
  confusionTurns = 0;
  confusionMap = {};
  extraTurnsLeft = 0;
  fallenAllies = { w: [], b: [] };
  selected = null;
  validMoves = [];
  targetMode = null;
  arrows = [];
  historyStack = [];
  gameOverFlag = false;

  playerBoxUses = {};
  save.equippedBox.forEach(id => {
    if (BOX_CATALOG[id]) playerBoxUses[id] = (playerBoxUses[id] || 0) + BOX_CATALOG[id].uses;
  });

  document.getElementById('match-log').innerHTML = '';
  logMsg(`Match started as <strong>${playerColor === 'w' ? 'White' : 'Black'}</strong> vs <strong>${BOTS[currentBot].name} (${BOTS[currentBot].elo} Elo)</strong>!`);
  renderAll();
  if (turn === botColor) setTimeout(runBotTurn, 420);
}
/* ========================================================================
   MOVEMENT & CHECK DETECTION
   ======================================================================== */function getPseudoMoves(r, c, bState = board) {
  const p = bState[r][c];
  if (!p || p.frozenTurns > 0) return [];
  const moves = [];
  const enemy = p.color === 'w' ? 'b' : 'w';

  const canCaptureTarget = (nr, nc, allowRoyal = true) => {
    const occ = bState[nr][nc];
    if (!occ || occ.color !== enemy) return false;
    if (!allowRoyal && isRoyal(occ)) return false;
    if (isProtectedByBodyguard(nr, nc, bState)) return false;
    return true;
  };

  const addStep = (nr, nc, canCap = true, allowRoyal = true) => {
    if (!inBounds(nr, nc)) return false;
    const t = bState[nr][nc];
    if (!t) { moves.push({ r: nr, c: nc, cap: false }); return true; }
    if (canCap && canCaptureTarget(nr, nc, allowRoyal)) moves.push({ r: nr, c: nc, cap: true });
    return false;
  };
  const addSlide = (dirs, maxD = 7) => dirs.forEach(([dr, dc]) => {
    for (let i = 1; i <= maxD; i++) if (!addStep(r + dr * i, c + dc * i)) break;
  });
  const addKnight = () => KNIGHT_DELTAS.forEach(([dr, dc]) => addStep(r + dr, c + dc));

  if (p.raceHorseActive) { addKnight(); return moves; }
  if (p.sandiSteps > 0) {
    // King+1 movement, strictly unable to capture Royals
    for (let dr = -2; dr <= 2; dr++) for (let dc = -2; dc <= 2; dc++) if (dr || dc) addStep(r + dr, c + dc, true, false);
    return moves;
  }

  let t = (p.flamboyantTurns > 0 && p.type === 'B') ? 'Q' : p.type;
  if (confusionTurns > 0 && !isRoyal(p) && confusionMap[t]) t = confusionMap[t];

  if (t === 'P') {
    const dir = p.color === 'w' ? -1 : 1;
    const startRow = p.color === 'w' ? 6 : 1;
    if (inBounds(r + dir, c) && !bState[r + dir][c]) {
      moves.push({ r: r + dir, c, cap: false });
      if (r === startRow && !bState[r + dir * 2][c]) moves.push({ r: r + dir * 2, c, cap: false });
    }
    [-1, 1].forEach(dc => {
      if (inBounds(r + dir, c + dc) && canCaptureTarget(r + dir, c + dc)) {
        moves.push({ r: r + dir, c: c + dc, cap: true });
      }
    });
  } else if (t === 'R') addSlide(ORTHO_DIRS);
  else if (t === 'B') addSlide(DIAG_DIRS);
  else if (t === 'Q') addSlide(ALL_DIRS);
  else if (t === 'K' || t === 'MBOX') addSlide(ALL_DIRS, 1);
  else if (t === 'N') addKnight();
  else if (t === 'GUARD') { addSlide(DIAG_DIRS); addSlide(ORTHO_DIRS, 1); }
  else if (t === 'TSAR') {
    ALL_DIRS.forEach(([dr, dc]) => addStep(r + dr, c + dc, false));
    DIAG_DIRS.forEach(([dr, dc]) => {
      for (let i = 1; i <= 2; i++) {
        const nr = r + dr * i, nc = c + dc * i;
        if (!inBounds(nr, nc)) break;
        if (bState[nr][nc]) {
          if (canCaptureTarget(nr, nc)) moves.push({ r: nr, c: nc, cap: true });
          break;
        }
      }
    });
  } else if (t === 'AMAZON') {
    ALL_DIRS.forEach(([dr, dc]) => {
      for (let i = 1; i <= 7; i++) {
        const nr = r + dr * i, nc = c + dc * i;
        if (!inBounds(nr, nc)) break;
        const occ = bState[nr][nc];
        if (!occ) moves.push({ r: nr, c: nc, cap: false });
        else if (canCaptureTarget(nr, nc)) moves.push({ r: nr, c: nc, cap: true });
      }
    });
    addKnight();
  }

  if (t === 'PONY' || p.ponTurns > 0) {
    const upDir = p.color === 'w' ? -1 : 1;
    const dirs = t === 'PONY'
      ? [[0, 1, 7], [0, -1, 7], [upDir, 0, 3]]
      : [[0, 1, 7], [0, -1, 7], [1, 0, 7], [-1, 0, 7]];
    dirs.forEach(([dr, dc, maxD]) => {
      const jumped = [];
      for (let i = 1; i <= maxD; i++) {
        const nr = r + dr * i, nc = c + dc * i;
        if (!inBounds(nr, nc)) break;
        const occ = bState[nr][nc];
        const enemyTrample = jumped.length >= 2
          ? jumped.filter(pos => bState[pos.r][pos.c]?.color === enemy && !isProtectedByBodyguard(pos.r, pos.c, bState))
          : [];
        if (!occ) {
          if (t === 'PONY' || jumped.length > 0) {
            moves.push({ r: nr, c: nc, cap: enemyTrample.length > 0, trample: enemyTrample });
          }
        } else {
          if (canCaptureTarget(nr, nc) && (t === 'PONY' || jumped.length > 0)) {
            moves.push({ r: nr, c: nc, cap: true, trample: enemyTrample });
          }
          jumped.push({ r: nr, c: nc });
        }
      }
    });
  }
  if (p.knightPosTurns > 0) addKnight();
  return moves;
}
function isSideInCheck(color, bState = board) {
  let rp = null;
  for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) {
    if (bState[r][c]?.color === color && isRoyal(bState[r][c])) rp = { r, c };
  }
  if (!rp) return true;
  const enemy = color === 'w' ? 'b' : 'w';
  for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) {
    if (bState[r][c]?.color === enemy) {
      if (getPseudoMoves(r, c, bState).some(m => (m.r === rp.r && m.c === rp.c) || m.trample?.some(t => t.r === rp.r && t.c === rp.c))) {
        return true;
      }
    }
  }
  return false;
}
function canSwapWithTarget(sr, sc, tr, tc) {
  if (sr === tr && sc === tc) return false;
  const target = board[tr][tc];
  if (!target || isRoyal(target)) return false;
  if (Math.abs(sr - tr) <= 1 && Math.abs(sc - tc) <= 1) return true;
  const src = board[sr][sc];
  const t = (src.flamboyantTurns > 0 && src.type === 'B') ? 'Q' : src.type;
  const checkRay = (dirs, maxD = 7) => dirs.some(([dr, dc]) => {
    for (let i = 1; i <= maxD; i++) {
      const nr = sr + dr * i, nc = sc + dc * i;
      if (!inBounds(nr, nc)) break;
      if (nr === tr && nc === tc) return true;
      if (board[nr][nc]) break;
    }
    return false;
  });
  if (t === 'R') return checkRay(ORTHO_DIRS);
  if (t === 'B') return checkRay(DIAG_DIRS);
  if (t === 'Q') return checkRay(ALL_DIRS);
  if (t === 'GUARD') return checkRay(DIAG_DIRS);
  if (t === 'N') return KNIGHT_DELTAS.some(([dr, dc]) => sr + dr === tr && sc + dc === tc);
  if (t === 'P') return sr + (src.color === 'w' ? -1 : 1) === tr && Math.abs(sc - tc) === 1;
  if (t === 'AMAZON') return checkRay(ALL_DIRS) || KNIGHT_DELTAS.some(([dr, dc]) => sr + dr === tr && sc + dc === tc);
  if (t === 'PONY') return checkRay([[0, 1], [0, -1]], 7) || checkRay([[src.color === 'w' ? -1 : 1, 0]], 3);
  return false;
}
const isValidSummonSquare = (r, c, color) => !board[r][c] && !(color === 'w' && r <= 2) && !(color === 'b' && r >= 5);
/* ========================================================================
   MOVE EXECUTION, MINES, DOLLARS & TURN CYCLE
   ======================================================================== */function checkMineDetonation(r, c) {
  const mineIdx = activeMines.findIndex(m => m.r === r && m.c === c);
  if (mineIdx === -1) return false;
  activeMines.splice(mineIdx, 1);
  logMsg(`💥 <strong>LANDMINE DETONATED!</strong> 3x3 blast wiped out non-Royals!`);
  for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
    const nr = r + dr, nc = c + dc;
    if (inBounds(nr, nc) && board[nr][nc] && !isRoyal(board[nr][nc])) {
      recordFallen(board[nr][nc]);
      board[nr][nc] = null;
    }
  }
  return true;
}
function checkDollarPickup(r, c, moverColor) {
  const idx = activeDollars.findIndex(d => d.r === r && d.c === c);
  if (idx === -1) return;
  const dol = activeDollars[idx];
  if (dol.ownerColor !== moverColor) {
    activeDollars.splice(idx, 1);
    if (moverColor === playerColor) {
      save.gelo += 10;
      commitSave();
      logMsg(`💵 You scooped up the <strong>10 Gelo</strong> bait (+10 Gelo)!`);
    } else {
      logMsg(`💵 <strong>${BOTS[currentBot].name}</strong> picked up the 10 Gelo bait!`);
    }
  }
}
function executeMove(sr, sc, move) {
  if (gameOverFlag) return;
  historyStack.push(JSON.stringify({ board, turn, turnNum, playerBoxUses, botBoxUses, duplicatesUsedThisTurn, activeMines, activeDollars, confusionTurns, confusionMap, extraTurnsLeft, fallenAllies }));
  if (historyStack.length > 10) historyStack.shift();
  arrows = [];
  const p = board[sr][sc];
  const target = board[move.r][move.c];

  if (p.lobotomized) {
    p.lobotomized = false;
    logMsg(`🤡 Lobotomy wore off — revealed <strong>${p.color === playerColor ? 'Your' : "Bot's"} ${PIECE_META[p.type].name}</strong>!`);
  }
  if (target?.lobotomized) {
    target.lobotomized = false;
    logMsg(`🤡 Revealed <strong>${target.color === playerColor ? 'Your' : "Bot's"} ${PIECE_META[target.type].name}</strong>!`);
  }

  if (p.sandiSteps > 0) spawnSandevistanGhost(sr, sc, p);
  move.trample?.forEach(pos => {
    const v = board[pos.r][pos.c];
    if (v && v.color !== p.color && !isRoyal(v)) {
      v.lobotomized = false;
      logMsg(`🏇 Trampled enemy ${PIECE_META[v.type].name}!`);
      recordFallen(v);
      board[pos.r][pos.c] = null;
    }
  });

  if (target) {
    if (target.type === 'TSAR' && target.tsarIronGuard) {
      target.tsarIronGuard = false;
      logMsg(`🔩 <strong>Tsar Iron Plating</strong> deflected ${PIECE_META[p.type].name}'s attack!`);
      return endTurn();
    }
    if (target.gaslit) {
      target.gaslit = false;
      logMsg(`🎭 <strong>GASLIGHT!</strong> That "Pawn" was the <strong>Queen</strong> all along—she deflected the hit & knocked the attacker back!`);
      const kr = move.r + Math.sign(sr - move.r) * 2;
      const kc = move.c + Math.sign(sc - move.c) * 2;
      if (inBounds(kr, kc) && !board[kr][kc]) { board[kr][kc] = p; board[sr][sc] = null; }
      return endTurn();
    }
    if (target.shield) {
      target.shield = false;
      logMsg(`🛡️ <strong>2nd-Life Shield</strong> saved ${PIECE_META[target.type].name} and knocked back the attacker!`);
      if (p.type !== 'N' && p.type !== 'PONY') {
        const kr = move.r + Math.sign(sr - move.r) * 2;
        const kc = move.c + Math.sign(sc - move.c) * 2;
        if (inBounds(kr, kc) && !board[kr][kc]) { board[kr][kc] = p; board[sr][sc] = null; }
      }
      return endTurn();
    }
    if (isRoyal(target)) {
      const usesMap = target.color === playerColor ? playerBoxUses : botBoxUses;
      if (usesMap.get_out > 0) {
        usesMap.get_out--;
        const empty = [];
        for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) if (!board[r][c]) empty.push({ r, c });
        const safe = empty[Math.floor(Math.random() * empty.length)];
        if (safe) {
          board[safe.r][safe.c] = target;
          board[move.r][move.c] = p;
          board[sr][sc] = null;
          logMsg(`🃏 <strong>Get Out Of Mate Free Card</strong> teleported ${PIECE_META[target.type].name} to safety!`);
          return endTurn();
        }
      }
    }
    if (target.type === 'MBOX') {
      const pool = ['Q', 'R', 'B', 'N', 'PONY', 'TSAR', 'GUARD', 'AMAZON'];
      const roll = pool[Math.floor(Math.random() * pool.length)];
      const spawned = makePiece(roll, target.color, roll === 'AMAZON' ? 'N' : roll);
      if (roll === 'AMAZON') spawned.summonCapsLeft = 3;
      board[move.r][move.c] = spawned;
      board[sr][sc] = null;
      logMsg(`🎁 Mystery Box broke open into <strong>${PIECE_META[roll].name}</strong>!`);
      return endTurn();
    }
    if (p.bombed) {
      logMsg(`💣 <strong>BOOM!</strong> Bomberman detonated!`);
      recordFallen(p);
      recordFallen(target);
      board[sr][sc] = null;
      board[move.r][move.c] = null;
      for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
        const nr = move.r + dr, nc = move.c + dc;
        if (inBounds(nr, nc) && board[nr][nc]?.color === p.color && !isRoyal(board[nr][nc])) {
          recordFallen(board[nr][nc]);
          board[nr][nc] = null;
        }
      }
      return endTurn();
    }
    if (isRoyal(target)) {
      board[move.r][move.c] = p;
      board[sr][sc] = null;
      renderAll();
      return handleGameOver(p.color === playerColor, `${PIECE_META[target.type].name} captured!`);
    }
    recordFallen(target);
  }

  board[move.r][move.c] = p;
  board[sr][sc] = null;

  checkDollarPickup(move.r, move.c, p.color);
  if (checkMineDetonation(move.r, move.c)) return endTurn();

  const promoRow = p.mainCharacter ? (p.color === 'w' ? 2 : 5) : (p.color === 'w' ? 0 : 7);
  if (p.type === 'P' && (p.color === 'w' ? move.r <= promoRow : move.r >= promoRow)) {
    const promotedQ = makePiece('Q', p.color, 'Q');
    if (p.shield) promotedQ.shield = true;
    board[move.r][move.c] = promotedQ;
    logMsg(p.mainCharacter ? `👑 <strong>MAIN CHARACTER MOMENT!</strong> Protagonist Pawn promoted 2 rows early into a Queen!` : `👑 Pawn promoted to Queen!`);
  }
  if (target && p.summonCapsLeft !== null && --p.summonCapsLeft <= 0) {
    recordFallen(p);
    board[move.r][move.c] = null;
    logMsg(`🦄 Summoned Amazon hit 3 captures and dipped!`);
  }

  if (p.stompActive) {
    p.stompActive = false;
    logMsg(`💥 <strong>Stomp!</strong> Shockwave threw nearby pieces back!`);
    ALL_DIRS.forEach(([dr, dc]) => {
      const nr = move.r + dr, nc = move.c + dc, tr = nr + dr, tc = nc + dc;
      if (inBounds(nr, nc) && board[nr][nc] && inBounds(tr, tc) && !board[tr][tc]) {
        board[tr][tc] = board[nr][nc];
        board[nr][nc] = null;
      }
    });
  }

  if (p.raceHorseActive) {
    p.raceHorseActive = false;
    selected = { r: move.r, c: move.c };
    const enemy = p.color === 'w' ? 'b' : 'w';
    validMoves = KNIGHT_DELTAS.map(([dr, dc]) => ({ r: move.r + dr, c: move.c + dc }))
      .filter(m => inBounds(m.r, m.c) && (!board[m.r][m.c] || (board[m.r][m.c].color === enemy && !isProtectedByBodyguard(m.r, m.c))))
      .map(m => ({ ...m, cap: !!board[m.r][m.c] }));
    logMsg(`🏇 <strong>Race Horse!</strong> Make your 2nd Knight L-jump!`);
    return renderAll();
  }

  if (p.sandiSteps > 0) {
    p.sandiSteps--;
    if (target) p.sandiCaps++;
    if (p.sandiSteps > 0 && p.sandiCaps < 2) {
      selected = { r: move.r, c: move.c };
      validMoves = getPseudoMoves(move.r, move.c);
      logMsg(`⚡ Sandevistan active (${p.sandiSteps} steps, ${2 - p.sandiCaps} captures left)`);
      return renderAll();
    }
    p.sandiSteps = 0;
    p.sandiCaps = 0;
    logMsg(`⚡ Sandevistan cooldown.`);
  }
  endTurn();
}
function endTurn() {
  if (gameOverFlag) return;
  for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) {
    const p = board[r][c];
    if (p?.color === turn) {
      if (p.ponTurns > 0) p.ponTurns--;
      if (p.knightPosTurns > 0) p.knightPosTurns--;
      if (p.flamboyantTurns > 0) p.flamboyantTurns--;
      if (p.frozenTurns > 0) p.frozenTurns--;
    }
  }

  // Tick active "O, a dollar!" baits placed by the player whose turn just ended
  for (let i = activeDollars.length - 1; i >= 0; i--) {
    const dol = activeDollars[i];
    if (dol.ownerColor === turn) {
      dol.turnsLeft--;
      if (dol.turnsLeft <= 0) {
        activeDollars.splice(i, 1);
        const targetSide = dol.ownerColor === 'w' ? 'b' : 'w';
        const candidates = [];
        for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) {
          const vp = board[r][c];
          if (vp?.color === targetSide && !isRoyal(vp) && !isProtectedByBodyguard(r, c)) {
            candidates.push({ r, c, vp, val: PIECE_VALS[vp.type] || 1 });
          }
        }
        if (candidates.length) {
          candidates.sort((a, b) => b.val - a.val);
          const victim = candidates[0];
          recordFallen(victim.vp);
          board[victim.r][victim.c] = null;
          logMsg(`💵💥 <strong>O, A DOLLAR!</strong> Ignored for 5 turns — ${targetSide === playerColor ? 'Your' : "Bot's"} most valuable piece (<strong>${PIECE_META[victim.vp.type].name}</strong>) IMPLODED!`);
        } else {
          logMsg(`💵 10 Gelo bait expired (no non-Royal enemy pieces left to implode).`);
        }
      }
    }
  }

  if (confusionTurns > 0) {
    confusionTurns--;
    if (confusionTurns > 0) rollConfusionMap();
    else logMsg(`😵‍💫 Confusion wore off — normal movement restored.`);
  }
  selected = null;
  validMoves = [];
  targetMode = null;
  duplicatesUsedThisTurn = 0;

  if (extraTurnsLeft > 0) {
    extraTurnsLeft--;
    logMsg(`💀 <strong>EXTRA TURN!</strong> Opponent is still trying to process what just sprinted across the screen!`);
    renderAll();
    if (turn === botColor) setTimeout(runBotTurn, 380);
    return;
  }

  turn = turn === 'w' ? 'b' : 'w';
  if (turn === 'w') turnNum++;
  if (isSideInCheck(turn)) {
    logMsg(`⚠️ <strong>CHECK!</strong> ${turn === playerColor ? 'Your' : "Bot's"} Royal is under attack!`);
  }
  renderAll();
  if (turn === botColor) setTimeout(runBotTurn, 380);
}
/* ========================================================================
   V1.4 TUFF UPDATE, V1.3 LOBOTOMISED & V1.2 AURA VFX & SPECIAL ABILITIES
   ======================================================================== */function triggerSandevistanCyberpsychosis(sr, sc, ownerColor) {
  const who = ownerColor === playerColor ? 'Your' : `<strong>${BOTS[currentBot].name}'s</strong>`;
  const knightPiece = board[sr][sc];
  logMsg(`💀⚡ <strong>CYBERPSYCHOSIS OVERLOAD!</strong> ${who} Knight went full Chaffia mode, shooting Sandevistan trails everywhere (sparing allies)!`);

  let cr = sr, cc = sc;
  const bursts = 4 + Math.floor(Math.random() * 4);
  for (let b = 0; b < bursts; b++) {
    const [dr, dc] = ALL_DIRS[Math.floor(Math.random() * ALL_DIRS.length)];
    const steps = 1 + Math.floor(Math.random() * 3);
    for (let s = 0; s < steps; s++) {
      const nr = cr + dr, nc = cc + dc;
      if (!inBounds(nr, nc)) break;
      const occ = board[nr][nc];
      // Do not kill allies or Royals during cyberpsychosis rampage
      if (occ && (occ.color === ownerColor || isRoyal(occ) || isProtectedByBodyguard(nr, nc))) break;
      spawnSandevistanGhost(cr, cc, knightPiece);
      if (occ) {
        logMsg(`⚡ Cyberpsycho trail shredded ${PIECE_META[occ.type].name}!`);
        recordFallen(occ);
      }
      board[nr][nc] = knightPiece;
      board[cr][cc] = null;
      cr = nr;
      cc = nc;
    }
  }
  // Final afterimage burst before the Knight burns out
  ALL_DIRS.forEach(([dr, dc]) => {
    if (inBounds(cr + dr, cc + dc)) spawnSandevistanGhost(cr + dr, cc + dc, knightPiece);
  });
  recordFallen(knightPiece);
  board[cr][cc] = null;
  logMsg(`💀 The cyberpsycho Knight finally burned out in a shower of neon afterimages!`);
}
function triggerRugpull(qr, qc, ownerColor) {
  const who = ownerColor === playerColor ? 'Your' : `<strong>${BOTS[currentBot].name}'s</strong>`;
  const queen = board[qr][qc];

  const smoke = document.createElement('div');
  smoke.className = 'rugpull-smoke';
  const vCol = playerColor === 'w' ? qc : 7 - qc;
  const vRow = playerColor === 'w' ? qr : 7 - qr;
  smoke.style.left = `${(vCol + 0.5) * 12.5}%`;
  smoke.style.top = `${(vRow + 0.5) * 12.5}%`;
  document.getElementById('board-wrap').appendChild(smoke);
  setTimeout(() => smoke.remove(), 1000);

  let wiped = 0;
  for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
    if (!dr && !dc) continue;
    const nr = qr + dr, nc = qc + dc;
    const vic = inBounds(nr, nc) ? board[nr][nc] : null;
    if (vic && !isRoyal(vic) && !isProtectedByBodyguard(nr, nc)) {
      recordFallen(vic);
      board[nr][nc] = null;
      wiped++;
    }
  }

  // Disappear in smoke and reappear near own Royal
  let rp = null;
  for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) {
    if (board[r][c]?.color === ownerColor && isRoyal(board[r][c])) rp = { r, c };
  }
  if (rp) {
    const safeSpots = ALL_DIRS.map(([dr, dc]) => ({ r: rp.r + dr, c: rp.c + dc })).filter(s => inBounds(s.r, s.c) && !board[s.r][s.c]);
    if (safeSpots.length) {
      const dest = safeSpots[Math.floor(Math.random() * safeSpots.length)];
      board[dest.r][dest.c] = queen;
      board[qr][qc] = null;
    }
  }
  logMsg(`💨📉 <strong>RUGPULL!</strong> ${who} Queen wiped out <strong>${wiped}</strong> pieces in a 3x3 radius and vanished in smoke next to the Royal!`);
}
function triggerAnderiuTeyet(kr, kc, ownerColor) {
  const who = ownerColor === playerColor ? 'Your' : `<strong>${BOTS[currentBot].name}'s</strong>`;
  const aura = document.createElement('div');
  aura.className = 'stinky-aura';
  const vCol = playerColor === 'w' ? kc : 7 - kc;
  const vRow = playerColor === 'w' ? kr : 7 - kr;
  aura.style.left = `${(vCol + 0.5) * 12.5}%`;
  aura.style.top = `${(vRow + 0.5) * 12.5}%`;
  document.getElementById('board-wrap').appendChild(aura);
  setTimeout(() => aura.remove(), 1200);

  let stunk = 0;
  for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
    if (!dr && !dc) continue;
    const nr = kr + dr, nc = kc + dc;
    const vic = inBounds(nr, nc) ? board[nr][nc] : null;
    if (vic && vic.color !== ownerColor && !isRoyal(vic) && !isProtectedByBodyguard(nr, nc)) {
      recordFallen(vic);
      board[nr][nc] = null;
      stunk++;
    }
  }
  logMsg(`🤢🟢 <strong>ANDERIU TEYET!</strong> ${who} King larped so hard he created a <strong>GREEN STINKY AURA</strong>, instantly killing <strong>${stunk}</strong> surrounding enemies!`);
}
function triggerLobotomy(ownerColor) {
  const who = ownerColor === playerColor ? 'You' : `<strong>${BOTS[currentBot].name}</strong>`;
  const slots = [];
  const pieces = [];
  for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) {
    const p = board[r][c];
    if (p && !isRoyal(p)) {
      slots.push({ r, c });
      pieces.push(p);
    }
  }
  for (let i = pieces.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pieces[i], pieces[j]] = [pieces[j], pieces[i]];
  }
  slots.forEach((pos, idx) => {
    const p = pieces[idx];
    p.color = Math.random() < 0.5 ? 'w' : 'b';
    p.lobotomized = true;
    board[pos.r][pos.c] = p;
  });
  logMsg(`🧠 <strong>LOBOTOMY!</strong> ${who} shuffled <strong>${pieces.length}</strong> pieces between both players — every non-Royal is now a mystery 🤡 until moved!`);
}
function triggerDidYouSeeThat(ownerColor) {
  const who = ownerColor === playerColor ? 'You' : `<strong>${BOTS[currentBot].name}</strong>`;
  const skel = document.createElement('div');
  skel.className = 'skeleton-sprint';
  skel.textContent = '💀';
  document.body.appendChild(skel);
  setTimeout(() => skel.remove(), 220);

  extraTurnsLeft = 1;
  logMsg(`🦴 <strong>DID YOU SEE THAT?!</strong> A skeleton sprinted across the screen in 0.15s — enemy is bamboozled! ${who} get <strong>2 turns in a row</strong>!`);
}
function triggerPawnCast(pr, pc, ownerColor) {
  const who = ownerColor === playerColor ? 'Your' : `<strong>${BOTS[currentBot].name}'s</strong>`;
  let stunned = 0;
  for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
    if (!dr && !dc) continue;
    const nr = pr + dr, nc = pc + dc;
    if (inBounds(nr, nc) && board[nr][nc]) {
      board[nr][nc].frozenTurns = 1;
      stunned++;
    }
  }
  logMsg(`🎙️ <strong>PAWNCAST!</strong> ${who} Pawn started a 3-hour podcast — <strong>${stunned}</strong> surrounding pieces are frozen in brainrot for 1 turn!`);
}
function triggerAuraWalk(kr, kc, ownerColor) {
  const who = ownerColor === playerColor ? 'Your' : `<strong>${BOTS[currentBot].name}'s</strong>`;
  const royal = board[kr][kc];
  const fwd = ownerColor === 'w' ? -1 : 1;

  document.body.classList.remove('aura-vignette');
  void document.body.offsetWidth;
  document.body.classList.add('aura-vignette');
  setTimeout(() => document.body.classList.remove('aura-vignette'), 1700);

  let curR = kr;
  let intimidated = 0;
  const checkAdjacentAura = (rPos, cPos) => {
    ALL_DIRS.forEach(([dr, dc]) => {
      const nr = rPos + dr, nc = cPos + dc;
      const vic = inBounds(nr, nc) ? board[nr][nc] : null;
      if (vic && vic.color !== ownerColor && !isRoyal(vic) && !isProtectedByBodyguard(nr, nc)) {
        recordFallen(vic);
        board[nr][nc] = null;
        intimidated++;
      }
    });
  };

  checkAdjacentAura(curR, kc);
  for (let step = 1; step <= 3; step++) {
    const nr = curR + fwd;
    if (!inBounds(nr, kc) || board[nr][kc]) break;
    board[nr][kc] = royal;
    board[curR][kc] = null;
    curR = nr;
    checkAdjacentAura(curR, kc);
  }
  logMsg(`🕶️ <strong>+10,000 AURA WALK!</strong> ${who} Royal marched forward unbothered — <strong>${intimidated}</strong> enemies self-destructed from pure intimidation!`);
}
function triggerInfiniteVoid(br, bc, ownerColor) {
  const who = ownerColor === playerColor ? 'Your' : `<strong>${BOTS[currentBot].name}'s</strong>`;
  const wrap = document.getElementById('board-wrap');
  [45, -45].forEach(deg => {
    const slash = document.createElement('div');
    slash.className = 'void-slash';
    slash.style.setProperty('--ang', `${deg}deg`);
    wrap.appendChild(slash);
    setTimeout(() => slash.remove(), 1000);
  });

  let erased = 0;
  DIAG_DIRS.forEach(([dr, dc]) => {
    for (let i = 1; i <= 7; i++) {
      const nr = br + dr * i, nc = bc + dc * i;
      if (!inBounds(nr, nc)) break;
      const vic = board[nr][nc];
      if (vic && vic.color !== ownerColor && !isRoyal(vic) && !isProtectedByBodyguard(nr, nc)) {
        recordFallen(vic);
        board[nr][nc] = null;
        erased++;
      }
    }
  });
  logMsg(`🤞 <strong>DOMAIN EXPANSION: INFINITE VOID!</strong> ${who} Bishop erased <strong>${erased}</strong> enemy pieces across its diagonals!`);
}
function launchBerlinWall(rr, rc, ownerColor, onComplete) {
  const who = ownerColor === playerColor ? 'Your' : `<strong>${BOTS[currentBot].name}'s</strong>`;
  logMsg(`🗿 <strong>BERLIN WALL!</strong> ${who} Rook sacrificed itself to launch 2 Stone Rooks forward!`);
  recordFallen(board[rr][rc]);
  board[rr][rc] = null;

  const dir = ownerColor === 'w' ? -1 : 1;
  const cols = [rc - 1, rc + 1].filter(c => c >= 0 && c < 8);
  const runners = [];
  cols.forEach(c => {
    if (!board[rr][c]) {
      board[rr][c] = makePiece('SROOK', ownerColor, 'R');
      runners.push({ r: rr, c });
    }
  });
  renderAll();

  if (!runners.length) return onComplete();

  const stepInterval = setInterval(() => {
    let anyMoved = false;
    runners.forEach(srObj => {
      if (srObj.done) return;
      const nr = srObj.r + dir;
      if (!inBounds(nr, srObj.c)) {
        board[srObj.r][srObj.c] = null;
        srObj.done = true;
        return;
      }
      const victim = board[nr][srObj.c];
      if (victim) {
        if (isRoyal(victim)) {
          const escape = ALL_DIRS.map(([dr, dc]) => ({ r: nr + dr, c: srObj.c + dc })).find(s => inBounds(s.r, s.c) && !board[s.r][s.c]);
          if (escape) {
            board[escape.r][escape.c] = victim;
            board[nr][srObj.c] = null;
            logMsg(`🗿 Stone Rook knocked ${PIECE_META[victim.type].name} aside and shattered!`);
          }
          board[srObj.r][srObj.c] = null;
          srObj.done = true;
          return;
        }
        if (!isProtectedByBodyguard(nr, srObj.c)) {
          recordFallen(victim);
          logMsg(`🗿 Stone Rook crushed ${PIECE_META[victim.type].name}!`);
        } else {
          board[srObj.r][srObj.c] = null;
          srObj.done = true;
          return;
        }
      }
      board[nr][srObj.c] = board[srObj.r][srObj.c];
      board[srObj.r][srObj.c] = null;
      srObj.r = nr;
      anyMoved = true;
    });
    renderAll();
    if (!anyMoved || runners.every(x => x.done)) {
      clearInterval(stepInterval);
      runners.forEach(x => { if (inBounds(x.r, x.c) && board[x.r][x.c]?.type === 'SROOK') board[x.r][x.c] = null; });
      renderAll();
      onComplete();
    }
  }, 140);
}
function triggerTidalWave(kr, kc, ownerColor) {
  const who = ownerColor === playerColor ? 'Your' : `<strong>${BOTS[currentBot].name}'s</strong>`;
  logMsg(`🌊 <strong>DOMAIN EXPANSION: TIDAL WAVE!</strong> ${who} Royal plunges the world into darkness and unleashes a massive tsunami!`);

  document.body.classList.remove('domain-blackout');
  void document.body.offsetWidth;
  document.body.classList.add('domain-blackout');
  setTimeout(() => document.body.classList.remove('domain-blackout'), 1850);

  const ring = document.createElement('div');
  ring.className = 'tidal-ring';
  const vCol = playerColor === 'w' ? kc : 7 - kc;
  const vRow = playerColor === 'w' ? kr : 7 - kr;
  ring.style.left = `${(vCol + 0.5) * 12.5}%`;
  ring.style.top = `${(vRow + 0.5) * 12.5}%`;
  document.getElementById('board-wrap').appendChild(ring);
  setTimeout(() => ring.remove(), 1850);

  for (let dist = 3; dist >= 1; dist--) {
    for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) {
      if (Math.max(Math.abs(r - kr), Math.abs(c - kc)) !== dist) continue;
      const target = board[r][c];
      if (!target || target.color === ownerColor) continue;
      if (isProtectedByBodyguard(r, c)) continue;
      const val = PIECE_VALS[target.type] || 3;
      if (!isRoyal(target) && val <= 2) {
        recordFallen(target);
        board[r][c] = null;
        logMsg(`🌊 Tidal Wave drowned enemy ${PIECE_META[target.type].name}!`);
      } else {
        const pushR = r + Math.sign(r - kr);
        const pushC = c + Math.sign(c - kc);
        if (inBounds(pushR, pushC) && !board[pushR][pushC]) {
          board[pushR][pushC] = target;
          board[r][c] = null;
        }
      }
    }
  }
}
function runChaffiaRampage(qr, qc, ownerColor) {
  const who = ownerColor === playerColor ? 'Your' : `<strong>${BOTS[currentBot].name}'s</strong>`;
  logMsg(`🗡️ <strong>8:35 PM — THE CHAFFIA ARRIVE!</strong> ${who} Queen goes batshit insane!`);
  const [dr, dc] = ALL_DIRS[Math.floor(Math.random() * ALL_DIRS.length)];
  const steps = 2 + Math.floor(Math.random() * 5);
  let cr = qr, cc = qc;
  const qPiece = board[qr][qc];
  for (let i = 0; i < steps; i++) {
    const nr = cr + dr, nc = cc + dc;
    if (!inBounds(nr, nc)) break;
    const victim = board[nr][nc];
    if (victim) {
      logMsg(`🗡️ Red Hand slaughtered ${victim.color === playerColor ? 'ALLY' : 'ENEMY'} ${PIECE_META[victim.type].name}!`);
      if (isRoyal(victim)) {
        board[nr][nc] = qPiece;
        board[cr][cc] = null;
        renderAll();
        return handleGameOver(victim.color === botColor, `Chaffia slaughtered ${PIECE_META[victim.type].name}!`);
      }
      recordFallen(victim);
    }
    board[nr][nc] = qPiece;
    board[cr][cc] = null;
    cr = nr;
    cc = nc;
  }
  endTurn();
}
/* ========================================================================
   ACTIVE BOT ABILITY & ENCHANT AI
   ======================================================================== */function tryBotUseAbilityOrEnchant() {
  const cfg = BOTS[currentBot];
  if (Math.random() > cfg.abilChance) return false;
  const botName = `🤖 <strong>${cfg.name}</strong>`;

  if ((botBoxUses.did_you_see_that || 0) > 0 && turnNum >= 2) {
    botBoxUses.did_you_see_that--;
    triggerDidYouSeeThat(botColor);
    renderAll();
    return false;
  }
  if ((botBoxUses.oh_a_dollar || 0) > 0) {
    const empties = [];
    for (let r = 2; r <= 5; r++) for (let c = 0; c < 8; c++) if (!board[r][c] && !activeDollars.some(d => d.r === r && d.c === c)) empties.push({ r, c });
    if (empties.length) {
      const sq = empties[Math.floor(Math.random() * empties.length)];
      botBoxUses.oh_a_dollar--;
      activeDollars.push({ r: sq.r, c: sq.c, ownerColor: botColor, turnsLeft: 5 });
      logMsg(`${botName} dropped 💵 <strong>O, a dollar!</strong> (10 Gelo bait — claim it in 5 turns or your best piece implodes!)`);
      renderAll();
      return false;
    }
  }
  if ((botBoxUses.lobotomy || 0) > 0 && turnNum >= 4) {
    botBoxUses.lobotomy--;
    triggerLobotomy(botColor);
    renderAll();
    return false;
  }
  if ((botBoxUses.tsar || 0) > 0 && isSideInCheck(botColor)) {
    for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) {
      const p = board[r][c];
      if (p?.color === botColor && p.type === 'K') {
        p.type = 'TSAR';
        p.tsarIronGuard = true;
        botBoxUses.tsar--;
        logMsg(`${botName} activated Box: 🔩 <strong>Tsar</strong> (Iron Plating armor)!`);
        renderAll();
        return false;
      }
    }
  }
  if ((botBoxUses.necromancy || 0) > 0 && fallenAllies[botColor].length > 0) {
    const backRows = botColor === 'w' ? [6, 7] : [0, 1];
    const spots = [];
    backRows.forEach(r => { for (let c = 0; c < 8; c++) if (!board[r][c]) spots.push({ r, c }); });
    if (spots.length) {
      fallenAllies[botColor].sort((a, b) => (PIECE_VALS[b.type] || 1) - (PIECE_VALS[a.type] || 1));
      const best = fallenAllies[botColor].shift();
      const sq = spots[Math.floor(Math.random() * spots.length)];
      botBoxUses.necromancy--;
      board[sq.r][sq.c] = makePiece(best.type, botColor, best.baseType);
      logMsg(`${botName} cast 💀 <strong>Necromancy</strong> and revived an immortal <strong>${PIECE_META[best.type].name}</strong>!`);
      endTurn();
      return true;
    }
  }
  if ((botBoxUses.confusion || 0) > 0 && confusionTurns === 0 && turnNum >= 3) {
    botBoxUses.confusion--;
    confusionTurns = 3;
    rollConfusionMap();
    logMsg(`${botName} activated 😵‍💫 <strong>Confusion</strong>! All piece movements scrambled for 3 turns!`);
    renderAll();
    return false;
  }
  if ((botBoxUses.minefield || 0) > 0) {
    const empties = [];
    for (let r = 2; r <= 5; r++) for (let c = 0; c < 8; c++) if (!board[r][c]) empties.push({ r, c });
    if (empties.length >= 3) {
      botBoxUses.minefield--;
      empties.sort(() => Math.random() - 0.5).slice(0, 3).forEach(s => activeMines.push({ r: s.r, c: s.c, ownerColor: botColor }));
      logMsg(`${botName} deployed 💥 <strong>Minefield</strong> (3 hidden mines planted)!`);
      renderAll();
      return false;
    }
  }
  if ((botBoxUses.summon || 0) > 0 && turnNum >= 2) {
    const spots = [];
    for (let r = 0; r <= 4; r++) for (let c = 0; c < 8; c++) if (isValidSummonSquare(r, c, botColor)) spots.push({ r, c });
    if (spots.length) {
      const sq = spots[Math.floor(Math.random() * spots.length)];
      const choices = (currentBot === 'harrid' && turnNum >= 3) ? ['AMAZON', 'GUARD', 'Q', 'PONY'] : ['PONY', 'GUARD', 'N', 'B'];
      const pick = choices[Math.floor(Math.random() * choices.length)];
      botBoxUses.summon--;
      const np = makePiece(pick, botColor, pick === 'AMAZON' ? 'N' : pick);
      if (pick === 'AMAZON') np.summonCapsLeft = 3;
      board[sq.r][sq.c] = np;
      logMsg(`${botName} used Box: 🌀 <strong>Summon</strong> (${PIECE_META[pick].name})!`);
      endTurn();
      return true;
    }
  }
  if ((botBoxUses.bomberman || 0) > 0) {
    const targets = [];
    for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) {
      if (board[r][c]?.color === playerColor && !isRoyal(board[r][c]) && !board[r][c].bombed) targets.push(board[r][c]);
    }
    if (targets.length) {
      targets[Math.floor(Math.random() * targets.length)].bombed = true;
      botBoxUses.bomberman--;
      logMsg(`${botName} used Box: 💣 <strong>Bomberman</strong> on one of your pieces!`);
      renderAll();
      return false;
    }
  }
  if ((botBoxUses.mystery_box || 0) > 0) {
    const pawns = [];
    for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) if (board[r][c]?.color === botColor && board[r][c].type === 'P') pawns.push({ r, c });
    if (pawns.length) {
      const sq = pawns[Math.floor(Math.random() * pawns.length)];
      board[sq.r][sq.c] = makePiece('MBOX', botColor, 'P');
      botBoxUses.mystery_box--;
      logMsg(`${botName} used Box: 🎁 turned a Pawn into a <strong>Mystery Box</strong>!`);
      renderAll();
      return false;
    }
  }

  const botPieces = [];
  for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) {
    const bp = board[r][c];
    if (bp?.color === botColor && bp.frozenTurns <= 0) botPieces.push({ r, c, p: bp });
  }
  botPieces.sort(() => Math.random() - 0.5);

  for (const { r, c, p } of botPieces) {
    for (const [eid, count] of Object.entries(p.charges)) {
      if (count <= 0) continue;
      if (eid === 'anderiu_teyet') {
        let nearEnemy = false;
        for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
          if (inBounds(r + dr, c + dc) && board[r + dr][c + dc]?.color === playerColor && !isRoyal(board[r + dr][c + dc])) nearEnemy = true;
        }
        if (nearEnemy) {
          p.charges[eid]--;
          triggerAnderiuTeyet(r, c, botColor);
          endTurn();
          return true;
        }
      } else if (eid === 'rugpull') {
        let nearEnemy = false;
        for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
          if (inBounds(r + dr, c + dc) && board[r + dr][c + dc]?.color === playerColor && !isRoyal(board[r + dr][c + dc])) nearEnemy = true;
        }
        if (nearEnemy) {
          p.charges[eid]--;
          triggerRugpull(r, c, botColor);
          endTurn();
          return true;
        }
      } else if (eid === 'pawncast') {
        p.charges[eid]--;
        triggerPawnCast(r, c, botColor);
        renderAll();
        return false;
      } else if (eid === 'aura_walk' && turnNum >= 4) {
        p.charges[eid]--;
        triggerAuraWalk(r, c, botColor);
        endTurn();
        return true;
      } else if (eid === 'infinite_void' && turnNum >= 3) {
        p.charges[eid]--;
        triggerInfiniteVoid(r, c, botColor);
        endTurn();
        return true;
      } else if (eid === 'main_character' && !p.mainCharacter) {
        p.charges[eid]--;
        p.mainCharacter = true;
        p.shield = true;
        logMsg(`${botName}'s Pawn triggered 👑 <strong>Main Character Syndrome</strong> (+2nd life shield & early promotion)!`);
        renderAll();
        return false;
      } else if (eid === 'yandere' && isSideInCheck(botColor)) {
        let rp = null;
        for (let kr = 0; kr < 8; kr++) for (let kc = 0; kc < 8; kc++) if (board[kr][kc]?.color === botColor && isRoyal(board[kr][kc])) rp = { r: kr, c: kc };
        if (rp) {
          for (let er = 0; er < 8; er++) for (let ec = 0; ec < 8; ec++) {
            const ep = board[er][ec];
            if (ep?.color === playerColor && !isRoyal(ep) && getPseudoMoves(er, ec).some(m => m.r === rp.r && m.c === rp.c)) {
              p.charges[eid]--;
              recordFallen(ep);
              board[er][ec] = p;
              board[r][c] = null;
              logMsg(`${botName}'s 🔪 <strong>Yandere Queen</strong> teleported and murdered your ${PIECE_META[ep.type].name}!`);
              endTurn();
              return true;
            }
          }
        }
      } else if (eid === 'tidal_wave' && isSideInCheck(botColor)) {
        p.charges[eid]--;
        triggerTidalWave(r, c, botColor);
        endTurn();
        return true;
      } else if (eid === 'berlin_wall' && turnNum >= 4) {
        p.charges[eid]--;
        launchBerlinWall(r, c, botColor, () => endTurn());
        return true;
      } else if (eid === 'gaslight' && !p.gaslit) {
        p.charges[eid]--;
        p.gaslit = true;
        logMsg(`${botName}'s Queen used 🎭 <strong>Gaslight</strong> and disguised herself as a Pawn!`);
        renderAll();
        return false;
      } else if (eid === 'mitosis') {
        const spot = [[0, -1], [0, 1]].map(([dr, dc]) => ({ r: r + dr, c: c + dc })).find(s => inBounds(s.r, s.c) && !board[s.r][s.c]);
        if (spot) {
          p.charges[eid]--;
          board[spot.r][spot.c] = makePiece('P', botColor, 'P');
          logMsg(`${botName}'s Pawn used 🧬 <strong>Mitosis</strong>!`);
          renderAll();
          return false;
        }
      } else if (eid === 'blessing') {
        if (turnNum >= 5) {
          const victims = [];
          for (let vr = 0; vr < 8; vr++) for (let vc = 0; vc < 8; vc++) {
            const vp = board[vr][vc];
            if (vp?.color === playerColor && !isRoyal(vp) && vp.type !== 'Q' && vp.type !== 'B') victims.push({ r: vr, c: vc, vp });
          }
          if (victims.length) {
            const pick = victims[Math.floor(Math.random() * victims.length)];
            p.charges[eid]--;
            triggerSkyBeam(playerColor === 'w' ? pick.c : 7 - pick.c);
            recordFallen(pick.vp);
            board[pick.r][pick.c] = null;
            logMsg(`${botName} cast ⚡ <strong>BLESSING SKY BEAM</strong> and obliterated your ${PIECE_META[pick.vp.type].name}!`);
            endTurn();
            return true;
          }
        }
        const allies = botPieces.filter(a => !a.p.shield);
        if (allies.length) {
          const ally = allies[Math.floor(Math.random() * allies.length)];
          p.charges[eid]--;
          ally.p.shield = true;
          logMsg(`${botName} cast 🛡️ <strong>Blessing Shield</strong> on ${PIECE_META[ally.p.type].name}!`);
          renderAll();
          return false;
        }
      } else if (eid === 'genghis') {
        p.charges[eid]--;
        let spawned = 0;
        for (const [dr, dc] of [[0, -1], [0, 1], [0, 2], [-1, 0], [1, 0], [2, 0]]) {
          if (spawned >= 3) break;
          const nr = r + dr, nc = c + dc;
          if (inBounds(nr, nc) && !board[nr][nc]) { board[nr][nc] = makePiece('N', botColor, 'N'); spawned++; }
        }
        if (spawned > 0) { logMsg(`${botName} activated 🏹 <strong>Genghis K. Night</strong> (+${spawned} Knights)!`); renderAll(); return false; }
      } else if (eid === 'duplicate' && duplicatesUsedThisTurn < 2) {
        const spot = ALL_DIRS.map(([dr, dc]) => ({ r: r + dr, c: c + dc })).find(s => inBounds(s.r, s.c) && !board[s.r][s.c]);
        if (spot) {
          p.charges[eid]--;
          duplicatesUsedThisTurn++;
          const clone = makePiece(p.type, botColor, 'N');
          clone.charges.duplicate = 0;
          board[spot.r][spot.c] = clone;
          logMsg(`${botName} used 👯 <strong>Duplicate</strong> (${duplicatesUsedThisTurn}/2 this turn)!`);
          renderAll();
          return false;
        }
      } else if (eid === 'amazon_enc') {
        p.charges[eid]--;
        board[r][c] = makePiece('AMAZON', botColor, 'N');
        logMsg(`${botName} ascended a Knight into 🦄 <strong>THE AMAZON</strong>!`);
        renderAll();
        return false;
      } else if (eid === 'flamboyant') {
        p.charges[eid]--;
        p.flamboyantTurns = 2;
        logMsg(`${botName}'s Bishop turned 💃 <strong>Flamboyant</strong>!`);
        renderAll();
        return false;
      } else if (eid === 'knight_pos') {
        p.charges[eid]--;
        p.knightPosTurns = 3;
        logMsg(`${botName}'s Bishop gained 🐴 <strong>Knight Possession</strong>!`);
        renderAll();
        return false;
      } else if (eid === 'pon_session') {
        p.charges[eid]--;
        p.ponTurns = 3;
        logMsg(`${botName}'s Rook gained 🏇 <strong>Pon-session</strong>!`);
        renderAll();
        return false;
      } else if (eid === 'stomp') {
        p.charges[eid]--;
        p.stompActive = true;
        logMsg(`${botName} primed 💥 <strong>Stomp</strong>!`);
        renderAll();
        return false;
      } else if (eid === 'chaffia' && turnNum >= 4) {
        p.charges[eid]--;
        runChaffiaRampage(r, c, botColor);
        return true;
      }
    }
  }
  return false;
}
function runBotTurn() {
  if (turn !== botColor || gameOverFlag) return;
  if (tryBotUseAbilityOrEnchant()) return;

  const allMoves = [];
  for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) {
    if (board[r][c]?.color === botColor && board[r][c].frozenTurns <= 0) {
      getPseudoMoves(r, c).forEach(m => allMoves.push({ sr: r, sc: c, move: m }));
    }
  }
  if (allMoves.length === 0) {
    logMsg(`🤖 <strong>${BOTS[currentBot].name}</strong> had no available moves and passed the turn!`);
    return endTurn();
  }

  const safeMoves = allMoves.filter(item => {
    const target = board[item.move.r][item.move.c];
    if (target && isRoyal(target)) return true;
    const clone = board.map(row => row.map(cell => cell ? { ...cell } : null));
    item.move.trample?.forEach(pos => { clone[pos.r][pos.c] = null; });
    clone[item.move.r][item.move.c] = clone[item.sr][item.sc];
    clone[item.sr][item.sc] = null;
    return !isSideInCheck(botColor, clone);
  });

  const pool = safeMoves.length > 0 ? safeMoves : allMoves;
  pool.sort((a, b) => {
    let va = board[a.move.r][a.move.c] ? PIECE_VALS[board[a.move.r][a.move.c].type] || 2 : 0;
    let vb = board[b.move.r][b.move.c] ? PIECE_VALS[board[b.move.r][b.move.c].type] || 2 : 0;
    if (activeDollars.some(d => d.r === a.move.r && d.c === a.move.c && d.ownerColor === playerColor)) va += 4;
    if (activeDollars.some(d => d.r === b.move.r && d.c === b.move.c && d.ownerColor === playerColor)) vb += 4;
    const noise = currentBot === 'easer' ? 5 : currentBot === 'norem' ? 1.8 : 0.35;
    return vb - va + (Math.random() - 0.5) * noise;
  });
  executeMove(pool[0].sr, pool[0].sc, pool[0].move);
}
/* ========================================================================
   PLAYER BOX ABILITY & PIECE ENCHANT TRIGGERS
   ======================================================================== */function triggerBoxAbility(id) {
  if (turn !== playerColor || (playerBoxUses[id] || 0) <= 0 || gameOverFlag) return;
  if (id === 'undo') {
    if (!historyStack.length) return logMsg('Nothing to undo!');
    const snap = JSON.parse(historyStack.pop());
    board = snap.board;
    turn = playerColor;
    turnNum = snap.turnNum;
    playerBoxUses = snap.playerBoxUses;
    duplicatesUsedThisTurn = snap.duplicatesUsedThisTurn || 0;
    activeMines = snap.activeMines || [];
    activeDollars = snap.activeDollars || [];
    confusionTurns = snap.confusionTurns || 0;
    confusionMap = snap.confusionMap || {};
    extraTurnsLeft = snap.extraTurnsLeft || 0;
    fallenAllies = snap.fallenAllies || { w: [], b: [] };
    playerBoxUses.undo--;
    selected = null;
    validMoves = [];
    arrows = [];
    logMsg(`⏪ <strong>Undo!</strong> Time rewound.`);
    return renderAll();
  }
  if (id === 'oh_a_dollar') {
    targetMode = { type: 'oh_a_dollar' };
    logMsg(`💵 Tap any empty square to drop <strong>10 Gelo</strong> bait!`);
    return renderAll();
  }
  if (id === 'lobotomy') {
    playerBoxUses.lobotomy--;
    triggerLobotomy(playerColor);
    selected = null;
    validMoves = [];
    return renderAll();
  }
  if (id === 'did_you_see_that') {
    playerBoxUses.did_you_see_that--;
    triggerDidYouSeeThat(playerColor);
    return renderAll();
  }
  if (id === 'tsar') {
    for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) {
      const p = board[r][c];
      if (p?.color === playerColor && isRoyal(p)) {
        p.type = p.type === 'K' ? 'TSAR' : 'K';
        p.tsarIronGuard = (p.type === 'TSAR');
        playerBoxUses.tsar--;
        if (selected?.r === r && selected?.c === c) validMoves = getPseudoMoves(r, c);
        logMsg(p.type === 'TSAR' ? `🔩 King forged into <strong>TSAR</strong> (+1 Iron Plating armor)!` : `♔ Reverted to <strong>King</strong>!`);
        return renderAll();
      }
    }
  }
  if (id === 'confusion') {
    playerBoxUses.confusion--;
    confusionTurns = 3;
    rollConfusionMap();
    if (selected) validMoves = getPseudoMoves(selected.r, selected.c);
    logMsg(`😵‍💫 <strong>CONFUSION!</strong> Every piece's movement rules scrambled for 3 turns!`);
    return renderAll();
  }
  if (id === 'minefield') {
    targetMode = { type: 'minefield', left: 3 };
    logMsg(`💥 Tap 3 empty squares to plant invisible landmines!`);
    return renderAll();
  }
  if (id === 'necromancy') {
    const fallen = fallenAllies[playerColor];
    if (!fallen.length) return logMsg(`💀 No fallen allies to revive yet!`);
    fallen.sort((a, b) => (PIECE_VALS[b.type] || 1) - (PIECE_VALS[a.type] || 1));
    const best = fallen[0];
    targetMode = { type: 'necromancy', pieceData: best };
    logMsg(`💀 Tap an empty square on your back 2 rows to revive an immortal <strong>${PIECE_META[best.type].name}</strong>!`);
    return renderAll();
  }
  if (id === 'summon') {
    const summonPool = turnNum >= 3
      ? ['Q', 'R', 'B', 'N', 'PONY', 'TSAR', 'GUARD', 'AMAZON']
      : ['Q', 'R', 'B', 'N', 'PONY', 'TSAR', 'GUARD'];
    return openPiecePicker(
      turnNum >= 3 ? 'Summon Piece (Excl. Pawn)' : 'Summon Piece (Amazon unlocks T3)',
      summonPool,
      chosen => {
        targetMode = { type: 'summon', pieceType: chosen };
        logMsg(`🌀 Tap an empty square on your 5 rows.`);
        renderAll();
      }
    );
  }
  if (id === 'bomberman') { targetMode = { type: 'bomberman' }; logMsg(`💣 Tap any enemy piece to plant a bomb!`); renderAll(); }
  if (id === 'mystery_box') { targetMode = { type: 'mystery_box' }; logMsg(`🎁 Tap one of your non-Royal pieces!`); renderAll(); }
}
function triggerPieceEnchant(eid) {
  if (!selected || turn !== playerColor || gameOverFlag) return;
  const { r, c } = selected;
  const p = board[r][c];
  if (!p || p.frozenTurns > 0 || (p.charges[eid] || 0) <= 0) return;

  if (eid.startsWith('swap_')) { targetMode = { type: 'swap', eid, sr: r, sc: c }; logMsg(`🔄 Tap a highlighted piece to Swap!`); }
  else if (eid === 'check_em') { targetMode = { type: 'check_em', eid, sr: r, sc: c }; logMsg(`🦘 Tap an empty square 2 tiles over an enemy!`); }
  else if (eid === 'en_pass_salt') { targetMode = { type: 'en_pass_salt', eid, sr: r, sc: c }; logMsg(`🧂 Tap an adjacent enemy piece!`); }
  else if (eid === 'pawncast') {
    p.charges[eid]--;
    triggerPawnCast(r, c, playerColor);
  } else if (eid === 'mitosis') {
    const spot = [[0, -1], [0, 1]].map(([dr, dc]) => ({ r: r + dr, c: c + dc })).find(s => inBounds(s.r, s.c) && !board[s.r][s.c]);
    if (!spot) return logMsg(`⚠️ Need an empty square to the left or right for Mitosis!`);
    p.charges[eid]--;
    board[spot.r][spot.c] = makePiece('P', playerColor, 'P');
    logMsg(`🧬 <strong>Mitosis!</strong> Pawn split into two!`);
  } else if (eid === 'kamikaze') {
    p.charges[eid]--;
    logMsg(`💥 <strong>KAMIKAZE!</strong> Pawn detonated in a 3x3 explosion!`);
    recordFallen(p);
    board[r][c] = null;
    for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
      const nr = r + dr, nc = c + dc;
      if (inBounds(nr, nc) && board[nr][nc] && !isRoyal(board[nr][nc]) && !isProtectedByBodyguard(nr, nc)) {
        recordFallen(board[nr][nc]);
        board[nr][nc] = null;
      }
    }
    selected = null;
    validMoves = [];
    return endTurn();
  } else if (eid === 'main_character') {
    p.charges[eid]--;
    p.mainCharacter = true;
    p.shield = true;
    const earlyRow = playerColor === 'w' ? 2 : 5;
    if (playerColor === 'w' ? r <= earlyRow : r >= earlyRow) {
      const promotedQ = makePiece('Q', playerColor, 'Q');
      promotedQ.shield = true;
      board[r][c] = promotedQ;
      validMoves = getPseudoMoves(r, c);
      logMsg(`👑 <strong>MAIN CHARACTER SYNDROME!</strong> Instant early Queen promotion + 2nd-life shield!`);
    } else {
      logMsg(`👑 <strong>Main Character Syndrome!</strong> Gained 2nd-life shield & promotes 2 rows early!`);
    }
  } else if (eid === 'pon_session') { p.charges[eid]--; p.ponTurns = 3; logMsg(`🏇 Rook activated <strong>Pon-session</strong>!`); }
  else if (eid === 'castle_castle') {
    for (let kr = 0; kr < 8; kr++) for (let kc = 0; kc < 8; kc++) {
      const k = board[kr][kc];
      if (k?.color === playerColor && isRoyal(k)) {
        p.charges[eid]--;
        board[kr][kc] = p;
        board[r][c] = k;
        selected = null;
        validMoves = [];
        logMsg(`🏰 <strong>Castle, Castle, Castle!</strong>`);
        return endTurn();
      }
    }
  } else if (eid === 'berlin_wall') {
    p.charges[eid]--;
    selected = null;
    validMoves = [];
    return launchBerlinWall(r, c, playerColor, () => endTurn());
  } else if (eid === 'knight_pos') { p.charges[eid]--; p.knightPosTurns = 3; validMoves = getPseudoMoves(r, c); logMsg(`🐴 <strong>Knight Possession</strong> active!`); }
  else if (eid === 'flamboyant') { p.charges[eid]--; p.flamboyantTurns = 2; validMoves = getPseudoMoves(r, c); logMsg(`💃 <strong>Flamboyant</strong> active!`); }
  else if (eid === 'blessing') { targetMode = { type: 'blessing', eid, sr: r, sc: c }; logMsg(`✨ Tap an ALLY for Shield, or ENEMY (Turn 5+) for 3D Sky Beam!`); }
  else if (eid === 'infinite_void') {
    p.charges[eid]--;
    triggerInfiniteVoid(r, c, playerColor);
    selected = null;
    validMoves = [];
    return endTurn();
  } else if (eid === 'gaslight') {
    p.charges[eid]--;
    p.gaslit = true;
    logMsg(`🎭 <strong>Gaslight!</strong> Queen disguised as a Pawn with a 2nd-life knockback decoy!`);
  } else if (eid === 'rugpull') {
    p.charges[eid]--;
    triggerRugpull(r, c, playerColor);
    selected = null;
    validMoves = [];
    return endTurn();
  } else if (eid === 'yandere') {
    if (!isSideInCheck(playerColor)) return logMsg(`🔪 Yandere only triggers while your Royal is in CHECK!`);
    let rp = null;
    for (let kr = 0; kr < 8; kr++) for (let kc = 0; kc < 8; kc++) if (board[kr][kc]?.color === playerColor && isRoyal(board[kr][kc])) rp = { r: kr, c: kc };
    for (let er = 0; er < 8; er++) for (let ec = 0; ec < 8; ec++) {
      const ep = board[er][ec];
      if (ep?.color === botColor && !isRoyal(ep) && getPseudoMoves(er, ec).some(m => m.r === rp.r && m.c === rp.c)) {
        p.charges[eid]--;
        recordFallen(ep);
        board[er][ec] = p;
        board[r][c] = null;
        selected = null;
        validMoves = [];
        logMsg(`🔪 <strong>YANDERE!</strong> Queen teleported and slaughtered ${PIECE_META[ep.type].name}!`);
        return endTurn();
      }
    }
    return logMsg(`⚠️ Could not lock onto a non-Royal attacker!`);
  } else if (eid === 'anderiu_teyet') {
    p.charges[eid]--;
    triggerAnderiuTeyet(r, c, playerColor);
    selected = null;
    validMoves = [];
    return endTurn();
  } else if (eid === 'tidal_wave') {
    p.charges[eid]--;
    triggerTidalWave(r, c, playerColor);
    selected = null;
    validMoves = [];
    return endTurn();
  } else if (eid === 'aura_walk') {
    p.charges[eid]--;
    triggerAuraWalk(r, c, playerColor);
    selected = null;
    validMoves = [];
    return endTurn();
  } else if (eid === 'duplicate') {
    if (duplicatesUsedThisTurn >= 2) return logMsg(`⚠️ Max <strong>2 Duplicates per turn</strong> reached!`);
    const spot = ALL_DIRS.map(([dr, dc]) => ({ r: r + dr, c: c + dc })).find(s => inBounds(s.r, s.c) && !board[s.r][s.c]);
    if (!spot) return logMsg('No empty adjacent space!');
    p.charges[eid]--;
    duplicatesUsedThisTurn++;
    const clone = makePiece(p.type, playerColor, 'N');
    clone.charges.duplicate = 0;
    board[spot.r][spot.c] = clone;
    logMsg(`👯 Knight duplicated! (${duplicatesUsedThisTurn}/2 used this turn)`);
  } else if (eid === 'race_horse') {
    if (turnNum <= 2) return logMsg('Cannot use on turns 1–2!');
    p.charges[eid]--;
    p.raceHorseActive = true;
    validMoves = getPseudoMoves(r, c);
    logMsg(`🏇 <strong>Race Horse</strong> active! Make 1st Knight L-jump.`);
  } else if (eid === 'stomp') { p.charges[eid]--; p.stompActive = true; logMsg(`💥 <strong>Stomp</strong> primed!`); }
  else if (eid === 'genghis') {
    p.charges[eid]--;
    let spawned = 0;
    for (const [dr, dc] of [[0, -1], [0, 1], [0, 2], [-1, 0], [1, 0], [2, 0]]) {
      if (spawned >= 3) break;
      const nr = r + dr, nc = c + dc;
      if (inBounds(nr, nc) && !board[nr][nc]) { board[nr][nc] = makePiece('N', playerColor, 'N'); spawned++; }
    }
    logMsg(`🏹 <strong>Genghis K. Night</strong> summoned ${spawned} knights!`);
  } else if (eid === 'sandevistan') {
    p.charges[eid]--;
    p.sandiUsesOnPiece++;
    if (p.sandiUsesOnPiece >= 3) {
      triggerSandevistanCyberpsychosis(r, c, playerColor);
      selected = null;
      validMoves = [];
      return endTurn();
    }
    p.sandiSteps = 9;
    p.sandiCaps = 0;
    validMoves = getPseudoMoves(r, c);
    logMsg(`⚡ <strong>SANDEVISTAN ACTIVATED!</strong> (Cannot take Royals • ${3 - p.sandiUsesOnPiece} implants left before Cyberpsychosis)`);
  } else if (eid === 'amazon_enc') {
    p.charges[eid]--;
    board[r][c] = makePiece('AMAZON', playerColor, 'N');
    validMoves = getPseudoMoves(r, c);
    logMsg(`🦄 Ascended into <strong>THE AMAZON</strong>!`);
  } else if (eid === 'chaffia') {
    p.charges[eid]--;
    return runChaffiaRampage(r, c, playerColor);
  }
  renderAll();
}
function handleTargetClick(r, c) {
  const tm = targetMode;
  const target = board[r][c];
  if (tm.type === 'oh_a_dollar') {
    if (target || activeDollars.some(d => d.r === r && d.c === c)) return logMsg('⚠️ Tap an empty square without a dollar!');
    playerBoxUses.oh_a_dollar--;
    activeDollars.push({ r, c, ownerColor: playerColor, turnsLeft: 5 });
    logMsg(`💵 Dropped <strong>10 Gelo</strong> on the board! If the enemy doesn't step on it within 5 turns, their best piece IMPLODES!`);
    targetMode = null;
    return renderAll();
  }
  if (tm.type === 'minefield') {
    if (target || activeMines.some(m => m.r === r && m.c === c)) return logMsg('⚠️ Tap an unmined empty square!');
    activeMines.push({ r, c, ownerColor: playerColor });
    tm.left--;
    if (tm.left <= 0) {
      playerBoxUses.minefield--;
      targetMode = null;
      logMsg(`💥 All 3 invisible landmines armed!`);
    } else {
      logMsg(`💥 Mine planted (${tm.left} left to place)...`);
    }
    return renderAll();
  }
  if (tm.type === 'necromancy') {
    const validBack = playerColor === 'w' ? (r >= 6) : (r <= 1);
    if (target || !validBack) return logMsg('⚠️ Tap an empty square on your back 2 rows!');
    playerBoxUses.necromancy--;
    const revived = fallenAllies[playerColor].shift();
    const np = makePiece(revived.type, playerColor, revived.baseType);
    np.summonCapsLeft = null;
    board[r][c] = np;
    logMsg(`💀 <strong>NECROMANCY!</strong> Revived an immortal <strong>${PIECE_META[revived.type].name}</strong>!`);
    targetMode = null;
    return endTurn();
  }
  if (tm.type === 'summon') {
    if (!isValidSummonSquare(r, c, playerColor)) return logMsg('⚠️ Invalid summon square!');
    playerBoxUses.summon--;
    const np = makePiece(tm.pieceType, playerColor, tm.pieceType === 'AMAZON' ? 'N' : tm.pieceType);
    if (tm.pieceType === 'AMAZON') np.summonCapsLeft = 3;
    if (tm.pieceType === 'TSAR') np.tsarIronGuard = true;
    board[r][c] = np;
    logMsg(`🌀 Summoned <strong>${PIECE_META[tm.pieceType].name}</strong>!`);
    targetMode = null;
    endTurn();
  } else if (tm.type === 'bomberman' && target?.color === botColor && !isRoyal(target)) {
    playerBoxUses.bomberman--;
    target.bombed = true;
    logMsg(`💣 Bomb planted!`);
    targetMode = null;
    renderAll();
  } else if (tm.type === 'mystery_box' && target?.color === playerColor && !isRoyal(target)) {
    playerBoxUses.mystery_box--;
    board[r][c] = makePiece('MBOX', playerColor, target.baseType);
    logMsg(`🎁 Turned into Mystery Box!`);
    targetMode = null;
    renderAll();
  } else if (tm.type === 'swap' && target && canSwapWithTarget(tm.sr, tm.sc, r, c)) {
    const src = board[tm.sr][tm.sc];
    src.charges[tm.eid]--;
    board[r][c] = src;
    board[tm.sr][tm.sc] = target;
    logMsg(`🔄 Swapped pieces!`);
    targetMode = null;
    endTurn();
  } else if (tm.type === 'check_em' && !target) {
    const dr = r - tm.sr, dc = c - tm.sc;
    if ((Math.abs(dr) === 2 || dr === 0) && (Math.abs(dc) === 2 || dc === 0) && (dr || dc)) {
      const mid = board[tm.sr + dr / 2][tm.sc + dc / 2];
      if (mid?.color === botColor && !isRoyal(mid) && !isProtectedByBodyguard(tm.sr + dr / 2, tm.sc + dc / 2)) {
        const src = board[tm.sr][tm.sc];
        src.charges[tm.eid]--;
        recordFallen(mid);
        board[tm.sr + dr / 2][tm.sc + dc / 2] = null;
        board[r][c] = src;
        board[tm.sr][tm.sc] = null;
        logMsg(`🦘 <strong>Check 'Em!</strong>`);
        targetMode = null;
        endTurn();
      }
    }
  } else if (tm.type === 'en_pass_salt' && target?.color === botColor && !isRoyal(target) && !isProtectedByBodyguard(r, c) && Math.abs(r - tm.sr) <= 1 && Math.abs(c - tm.sc) <= 1) {
    const src = board[tm.sr][tm.sc];
    src.charges[tm.eid]--;
    recordFallen(target);
    board[r][c] = src;
    board[tm.sr][tm.sc] = null;
    logMsg(`🧂 <strong>En, Pass the salt!</strong>`);
    targetMode = null;
    endTurn();
  } else if (tm.type === 'blessing' && target) {
    const src = board[tm.sr][tm.sc];
    if (target.color === playerColor) {
      src.charges[tm.eid]--;
      target.shield = true;
      logMsg(`🛡️ 2nd Life Shield applied!`);
      targetMode = null;
      renderAll();
    } else if (target.color === botColor && turnNum >= 5 && target.type !== 'Q' && target.type !== 'B' && !isRoyal(target) && !isProtectedByBodyguard(r, c)) {
      src.charges[tm.eid]--;
      triggerSkyBeam(playerColor === 'w' ? c : 7 - c);
      recordFallen(target);
      board[r][c] = null;
      logMsg(`⚡ <strong>ORBITAL BLESSING BEAM</strong> obliterated ${PIECE_META[target.type].name}!`);
      targetMode = null;
      endTurn();
    }
  }
}
function handleGameOver(playerWon, reason = '') {
  if (gameOverFlag) return;
  gameOverFlag = true;
  const cfg = BOTS[currentBot];
  const eloDelta = Math.round(32 * ((playerWon ? 1 : 0) - 1 / (1 + Math.pow(10, (cfg.elo - save.elo) / 400))));
  save.elo = Math.max(100, save.elo + eloDelta);
  const geloReward = playerWon
    ? cfg.minGelo + Math.floor(Math.random() * (cfg.maxGelo - cfg.minGelo + 1))
    : Math.max(2, Math.floor(cfg.minGelo / 2));
  save.gelo += geloReward;
  commitSave();
  showGachaPopup(
    playerWon ? 'Legendary' : 'Common',
    playerWon ? '🏆' : '💀',
    `${playerWon ? 'VICTORY' : 'DEFEAT'} vs ${cfg.name}`,
    `+${geloReward} Gelo | ${eloDelta >= 0 ? '+' : ''}${eloDelta} Elo (Now ${save.elo} Elo)`,
    `${reason}`
  );
}
/* ========================================================================
   TACTICAL PLANNING ARROWS (L-SHAPED KNIGHT ARROWS)
   ======================================================================== */function toggleArrowMode() {
  arrowDrawMode = !arrowDrawMode;
  const btn = document.getElementById('arrow-mode-btn');
  btn.textContent = arrowDrawMode ? '🏹 ON' : '🏹 Off';
  btn.classList.toggle('active-tab', arrowDrawMode);
}
function getSquareFromEvent(e) {
  const rect = document.getElementById('board-wrap').getBoundingClientRect();
  const cx = e.touches ? e.touches[0].clientX : e.clientX;
  const cy = e.touches ? e.touches[0].clientY : e.clientY;
  const vc = Math.floor(((cx - rect.left) / rect.width) * 8);
  const vr = Math.floor(((cy - rect.top) / rect.height) * 8);
  if (vr < 0 || vr > 7 || vc < 0 || vc > 7) return null;
  return playerColor === 'w' ? { r: vr, c: vc } : { r: 7 - vr, c: 7 - vc };
}
function renderArrows() {
  const svg = document.getElementById('arrow-layer');
  const defs = svg.querySelector('defs').outerHTML;
  let paths = '';
  arrows.forEach(a => {
    const p1 = { x: (playerColor === 'w' ? a.from.c : 7 - a.from.c) * 100 + 50, y: (playerColor === 'w' ? a.from.r : 7 - a.from.r) * 100 + 50 };
    const p2 = { x: (playerColor === 'w' ? a.to.c : 7 - a.to.c) * 100 + 50, y: (playerColor === 'w' ? a.to.r : 7 - a.to.r) * 100 + 50 };
    const dr = Math.abs(a.to.r - a.from.r), dc = Math.abs(a.to.c - a.from.c);
    if ((dr === 2 && dc === 1) || (dr === 1 && dc === 2)) {
      const corner = dr === 2 ? { x: p1.x, y: p2.y } : { x: p2.x, y: p1.y };
      paths += `<polyline points="${p1.x},${p1.y} ${corner.x},${corner.y} ${p2.x},${p2.y}" fill="none" stroke="rgba(251, 191, 36, 0.85)" stroke-width="14" stroke-linecap="round" stroke-linejoin="round" marker-end="url(#arrowhead)" />`;
    } else {
      paths += `<line x1="${p1.x}" y1="${p1.y}" x2="${p2.x}" y2="${p2.y}" stroke="rgba(56, 189, 248, 0.85)" stroke-width="14" stroke-linecap="round" marker-end="url(#arrowhead)" />`;
    }
  });
  svg.innerHTML = defs + paths;
}
const boardWrapEl = document.getElementById('board-wrap');
boardWrapEl.addEventListener('pointerdown', e => {
  if (e.button === 2 || arrowDrawMode) arrowDragStart = getSquareFromEvent(e);
});
boardWrapEl.addEventListener('pointerup', e => {
  if (arrowDragStart && (e.button === 2 || arrowDrawMode)) {
    const endSq = getSquareFromEvent(e);
    if (endSq && (endSq.r !== arrowDragStart.r || endSq.c !== arrowDragStart.c)) {
      const idx = arrows.findIndex(a => a.from.r === arrowDragStart.r && a.from.c === arrowDragStart.c && a.to.r === endSq.r && a.to.c === endSq.c);
      if (idx >= 0) arrows.splice(idx, 1);
      else arrows.push({ from: arrowDragStart, to: endSq });
      renderArrows();
    }
    arrowDragStart = null;
  }
});
/* ========================================================================
   GACHA SHOP, PITY & INVENTORY MANAGEMENT
   ======================================================================== */function adjBoost(type, delta) {
  gachaBoosts[type] = Math.max(0, Math.min(type === 'box' ? 5 : 2, gachaBoosts[type] + delta));
  document.getElementById('box-boost-num').textContent = gachaBoosts.box;
  document.getElementById('box-cost').textContent = 100 + gachaBoosts.box * 100;
  document.getElementById('ench-boost-num').textContent = gachaBoosts.enchant;
  document.getElementById('ench-cost').textContent = 300 + gachaBoosts.enchant * 300;
}
function rollWeightedRarity(boost, minIdx = 0) {
  const adj = RARITIES.map((r, idx) => ({ ...r, w: idx < minIdx ? 0 : r.weight * Math.pow(1 + boost * 0.45, idx) }));
  let roll = Math.random() * adj.reduce((s, r) => s + r.w, 0);
  for (const r of adj) {
    if (roll < r.w) return r.name;
    roll -= r.w;
  }
  return RARITIES[minIdx]?.name || 'Uncommon';
}
function rollGacha(type) {
  const cost = type === 'box' ? 100 + gachaBoosts.box * 100 : 300 + gachaBoosts.enchant * 300;
  if (save.gelo < cost) return logMsg('⚠️ Not enough Gelo!');
  save.gelo -= cost;

  if (type === 'box') {
    const pity = save.pityBox >= 2;
    const rar = rollWeightedRarity(gachaBoosts.box, pity ? 1 : 0);
    let pool = Object.values(BOX_CATALOG).filter(i => i.rarity === rar);
    if (!pool.length) pool = Object.values(BOX_CATALOG);
    if (pity) {
      const unowned = pool.filter(i => !save.ownedBox[i.id]);
      if (unowned.length) pool = unowned;
    }
    const won = pool[Math.floor(Math.random() * pool.length)];
    save.ownedBox[won.id] = (save.ownedBox[won.id] || 0) + 1;
    save.pityBox = won.rarity === 'Common' ? save.pityBox + 1 : 0;
    commitSave();
    showGachaPopup(won.rarity, won.icon, won.name, `Owned: ${save.ownedBox[won.id]}${pity ? ' • ✨ PITY!' : ''}`, won.desc);
  } else {
    const pity = save.pityEnchant >= 3;
    const rar = rollWeightedRarity(gachaBoosts.enchant, pity ? 2 : 0);
    let pool = ENCHANT_CATALOG.filter(e => e.rarity === rar);
    if (!pool.length) pool = ENCHANT_CATALOG;
    if (pity) {
      const unowned = pool.filter(e => !save.ownedEnchants[e.id]);
      if (unowned.length) pool = unowned;
    }
    const won = pool[Math.floor(Math.random() * pool.length)];
    save.ownedEnchants[won.id] = (save.ownedEnchants[won.id] || 0) + 1;
    save.pityEnchant = won.rarity === 'Common' ? save.pityEnchant + 1 : 0;
    commitSave();
    showGachaPopup(won.rarity, PIECE_META[won.piece].w, won.name, `${PIECE_META[won.piece].name} (Owned: ${save.ownedEnchants[won.id]})${pity ? ' • ✨ PITY!' : ''}`, won.desc);
  }
}
function showGachaPopup(rarity, icon, name, targetText, desc) {
  const modal = document.getElementById('gacha-modal');
  const card = document.getElementById('gacha-card');
  const rObj = RARITIES.find(r => r.name === rarity) || RARITIES[0];
  const highDropClasses = ['Epic', 'Mythical', 'Legendary', 'Ancient'];
  card.className = 'gacha-card' + (highDropClasses.includes(rarity) ? ` drop-${rarity}` : '');
  card.style.borderColor = rObj.color;
  card.style.boxShadow = `0 0 35px ${rObj.color}66`;
  const rLabel = document.getElementById('gacha-rarity');
  rLabel.textContent = `★ ${rarity.toUpperCase()} ★`;
  rLabel.className = `r-${rarity}`;
  document.getElementById('gacha-icon').textContent = icon;
  document.getElementById('gacha-name').textContent = name;
  document.getElementById('gacha-target').textContent = targetText;
  document.getElementById('gacha-desc').textContent = desc;
  modal.classList.add('open');
}
const closeGacha = () => document.getElementById('gacha-modal').classList.remove('open');
function openPiecePicker(title, keys, onPick) {
  const modal = document.getElementById('picker-modal');
  const grid = document.getElementById('picker-grid');
  document.getElementById('picker-title').textContent = title;
  grid.innerHTML = '';
  keys.forEach(k => {
    const btn = document.createElement('button');
    btn.innerHTML = `<div style="font-size:1.5rem;">${PIECE_META[k].w}</div><div style="font-size:0.72rem;">${PIECE_META[k].name}</div>`;
    btn.onclick = () => { modal.classList.remove('open'); onPick(k); };
    grid.appendChild(btn);
  });
  modal.classList.add('open');
}
function stretchBox() {
  if (save.boxSlots < 4 && save.gelo >= 500) { save.gelo -= 500; save.boxSlots++; commitSave(); renderInventory(); }
}function stretchSelectedPiece() {
  if (save.pieceSlots[invSelectedPiece] < 6 && save.gelo >= 500) { save.gelo -= 500; save.pieceSlots[invSelectedPiece]++; commitSave(); renderInventory(); }
}function addEquipBox(id) {
  if (save.equippedBox.length < save.boxSlots && save.equippedBox.filter(x => x === id).length < (save.ownedBox[id] || 0)) {
    save.equippedBox.push(id);
    commitSave();
    renderInventory();
  }
}function removeEquipBox(idx) { save.equippedBox.splice(idx, 1); commitSave(); renderInventory(); }function addEquipEnchant(id) {
  const list = save.equippedEnchants[invSelectedPiece];
  if (list.length < save.pieceSlots[invSelectedPiece] && list.filter(x => x === id).length < (save.ownedEnchants[id] || 0)) {
    list.push(id);
    commitSave();
    renderInventory();
  }
}function removeEquipEnchant(idx) { save.equippedEnchants[invSelectedPiece].splice(idx, 1); commitSave(); renderInventory(); }
function sellDuplicateBox(id) {
  const owned = save.ownedBox[id] || 0;
  const def = BOX_CATALOG[id];
  if (owned <= 1 || !def) return;
  save.ownedBox[id] = owned - 1;
  while (save.equippedBox.filter(x => x === id).length > save.ownedBox[id]) {
    const lastIdx = save.equippedBox.lastIndexOf(id);
    if (lastIdx >= 0) save.equippedBox.splice(lastIdx, 1);
  }
  save.gelo += def.sell;
  commitSave();
  renderInventory();
}
function sellDuplicateEnchant(id) {
  const owned = save.ownedEnchants[id] || 0;
  const def = ENCHANT_CATALOG.find(e => e.id === id);
  if (owned <= 1 || !def) return;
  save.ownedEnchants[id] = owned - 1;
  const eqList = save.equippedEnchants[def.piece];
  while (eqList.filter(x => x === id).length > save.ownedEnchants[id]) {
    const lastIdx = eqList.lastIndexOf(id);
    if (lastIdx >= 0) eqList.splice(lastIdx, 1);
  }
  save.gelo += def.sell;
  commitSave();
  renderInventory();
}
/* ========================================================================
   VFX & RENDERING
   ======================================================================== */function triggerSkyBeam(vCol) {
  const beam = document.createElement('div');
  beam.className = 'sky-beam';
  beam.style.left = `${vCol * 12.5}%`;
  document.getElementById('board-wrap').appendChild(beam);
  setTimeout(() => beam.remove(), 900);
}
function spawnSandevistanGhost(r, c, piece) {
  const wrap = document.getElementById('board-wrap');
  if (!wrap) return;
  const vCol = playerColor === 'w' ? c : 7 - c;
  const vRow = playerColor === 'w' ? r : 7 - r;
  const g = document.createElement('div');
  g.className = `sandi-board-ghost piece ${piece.color === 'w' ? 'white' : 'black'}`;
  g.style.left = `${vCol * 12.5}%`;
  g.style.top = `${vRow * 12.5}%`;
  g.textContent = PIECE_META[piece.type][piece.color];
  wrap.appendChild(g);
  setTimeout(() => g.remove(), 1500);
}
function renderAll() {
  commitSave();
  const wChk = isSideInCheck('w'), bChk = isSideInCheck('b'), curChk = turn === 'w' ? wChk : bChk;
  const confTag = confusionTurns > 0 ? ` • 😵‍💫${confusionTurns}T` : '';
  const extraTag = extraTurnsLeft > 0 ? ` • 🦴2X TURN` : '';
  document.getElementById('turn-indicator').textContent = `${turn === playerColor ? 'Your Turn' : 'Bot Turn'} (T${turnNum})${confTag}${extraTag}${curChk ? ' • ⚠️ CHECK!' : ''}`;
  document.getElementById('target-banner').textContent = targetMode ? `🎯 ${targetMode.type.toUpperCase()}` : '';

  const boardEl = document.getElementById('board');
  boardEl.innerHTML = '';
  const blind = botEnchants.B.includes('fow') && !board.some(row => row.some(p => p?.color === playerColor && p?.type === 'Q'));

  for (let vr = 0; vr < 8; vr++) for (let vc = 0; vc < 8; vc++) {
    const r = playerColor === 'w' ? vr : 7 - vr;
    const c = playerColor === 'w' ? vc : 7 - vc;
    const sq = document.createElement('div');
    sq.className = `sq ${(r + c) % 2 === 0 ? 'light' : 'dark'}`;
    sq.dataset.r = r;
    sq.dataset.c = c;
    if (selected?.r === r && selected?.c === c) sq.classList.add('selected');

    const mv = validMoves.find(m => m.r === r && m.c === c);
    if (mv) sq.classList.add(mv.cap ? 'valid-cap' : 'valid-move');

    if (targetMode) {
      const tm = targetMode, t = board[r][c];
      const ok = (tm.type === 'summon' && isValidSummonSquare(r, c, playerColor)) ||
        (tm.type === 'oh_a_dollar' && !t && !activeDollars.some(d => d.r === r && d.c === c)) ||
        (tm.type === 'minefield' && !t && !activeMines.some(m => m.r === r && m.c === c)) ||
        (tm.type === 'necromancy' && !t && (playerColor === 'w' ? r >= 6 : r <= 1)) ||
        (tm.type === 'bomberman' && t?.color === botColor && !isRoyal(t)) ||
        (tm.type === 'mystery_box' && t?.color === playerColor && !isRoyal(t)) ||
        (tm.type === 'swap' && t && canSwapWithTarget(tm.sr, tm.sc, r, c)) ||
        (tm.type === 'en_pass_salt' && t?.color === botColor && !isRoyal(t) && !isProtectedByBodyguard(r, c) && Math.abs(r - tm.sr) <= 1 && Math.abs(c - tm.sc) <= 1) ||
        (tm.type === 'blessing' && t && (t.color === playerColor || (turnNum >= 5 && t.type !== 'Q' && t.type !== 'B' && !isRoyal(t) && !isProtectedByBodyguard(r, c)))) ||
        (tm.type === 'check_em' && !t && (Math.abs(r - tm.sr) === 2 || r === tm.sr) && (Math.abs(c - tm.sc) === 2 || c === tm.sc) && (r !== tm.sr || c !== tm.sc) && board[tm.sr + (r - tm.sr) / 2][tm.sc + (c - tm.sc) / 2]?.color === botColor);
      if (ok) sq.classList.add('targetable');
    }

    if (blind) {
      let vis = false;
      for (let wr = -1; wr <= 1; wr++) for (let wc = -1; wc <= 1; wc++) {
        if (inBounds(r + wr, c + wc) && board[r + wr][c + wc]?.color === playerColor) vis = true;
      }
      if (!vis) sq.classList.add('fogged');
    }

    if (activeMines.some(m => m.r === r && m.c === c && m.ownerColor === playerColor)) {
      const mDot = document.createElement('div');
      mDot.style.cssText = 'position:absolute; bottom:3px; right:4px; font-size:0.65rem; opacity:0.85; pointer-events:none; z-index:3;';
      mDot.textContent = '💥';
      sq.appendChild(mDot);
    }

    const dol = activeDollars.find(d => d.r === r && d.c === c);
    if (dol) {
      const dBadge = document.createElement('div');
      dBadge.className = 'dollar-bait';
      dBadge.innerHTML = `<span>💵</span><small>10G (${dol.turnsLeft}T)</small>`;
      sq.appendChild(dBadge);
    }

    const p = board[r][c];
    if (p) {
      if (p.frozenTurns > 0) sq.classList.add('frozen');
      if (isRoyal(p) && ((p.color === 'w' && wChk) || (p.color === 'b' && bChk))) sq.classList.add('in-check');
      if (!p.lobotomized && (p.shield || p.tsarIronGuard || isProtectedByBodyguard(r, c))) {
        const ring = document.createElement('div');
        ring.className = 'shield-ring';
        if (p.tsarIronGuard && !p.shield) ring.style.borderColor = '#38bdf8';
        if (isProtectedByBodyguard(r, c)) ring.style.borderColor = '#4ade80';
        sq.appendChild(ring);
      }
      const span = document.createElement('span');
      if (p.lobotomized) {
        span.className = 'piece lobotomized';
        span.textContent = '🤡';
      } else {
        span.className = `piece ${p.color === 'w' ? 'white' : 'black'}`;
        const displayType = (p.gaslit && p.color !== playerColor) ? 'P' : p.type;
        span.textContent = PIECE_META[displayType][p.color];
      }
      sq.appendChild(span);
    }
    sq.onclick = () => onSquareClick(r, c);
    boardEl.appendChild(sq);
  }
  renderArrows();

  const boxHud = document.getElementById('hud-box-abils');
  boxHud.innerHTML = '';
  const uniqBox = [...new Set(save.equippedBox)];
  if (!uniqBox.length) boxHud.innerHTML = `<div style="font-size:0.72rem; color:var(--muted);">No Box abilities equipped.</div>`;
  uniqBox.forEach(id => {
    const def = BOX_CATALOG[id];
    const left = playerBoxUses[id] || 0;
    const btn = document.createElement('button');
    btn.className = `abil-btn r-${def.rarity}`;
    btn.disabled = turn !== playerColor || (left <= 0 && id !== 'get_out') || gameOverFlag;
    btn.innerHTML = `<span>${def.icon} ${def.name}</span><span>${id === 'get_out' ? (left > 0 ? left + 'x READY' : 'USED') : left + 'x'}</span>`;
    btn.onclick = () => triggerBoxAbility(id);
    boxHud.appendChild(btn);
  });

  const enchHud = document.getElementById('hud-piece-enchants');
  enchHud.innerHTML = '';
  if (selected && board[selected.r][selected.c]?.color === playerColor) {
    const p = board[selected.r][selected.c];
    if (p.lobotomized) {
      enchHud.innerHTML = `<div style="font-size:0.72rem; color:#f43f5e;">🤡 Lobotomized! Move this piece to reveal its identity & enchants.</div>`;
    } else if (p.frozenTurns > 0) {
      enchHud.innerHTML = `<div style="font-size:0.72rem; color:#38bdf8;">🎙️ Stunned by PawnCast for this turn!</div>`;
    } else {
      const uniqIds = [...new Set(save.equippedEnchants[p.baseType] || [])];
      if (!uniqIds.length) enchHud.innerHTML = `<div style="font-size:0.72rem; color:var(--muted);">No enchants on ${PIECE_META[p.baseType].name}.</div>`;
      uniqIds.forEach(eid => {
        const def = ENCHANT_CATALOG.find(e => e.id === eid);
        const charges = p.charges[eid] || 0;
        const isDupCapped = eid === 'duplicate' && duplicatesUsedThisTurn >= 2;
        const btn = document.createElement('button');
        btn.className = `abil-btn r-${def.rarity}`;
        btn.disabled = turn !== playerColor || def.passive || charges <= 0 || isDupCapped || gameOverFlag;
        btn.innerHTML = `<span>${def.name}</span><span>${def.passive ? 'PASSIVE' : isDupCapped ? '2/2 TURN' : charges + 'x'}</span>`;
        btn.onclick = () => triggerPieceEnchant(eid);
        enchHud.appendChild(btn);
      });
    }
  } else {
    enchHud.innerHTML = `<div style="font-size:0.72rem; color:var(--muted);">Tap one of your pieces.</div>`;
  }
}
function onSquareClick(r, c) {
  if (arrowDrawMode || turn !== playerColor || gameOverFlag) return;
  if (arrows.length) { arrows = []; renderArrows(); }
  if (targetMode) return handleTargetClick(r, c);
  const mv = validMoves.find(m => m.r === r && m.c === c);
  if (selected && mv) return executeMove(selected.r, selected.c, mv);
  const p = board[r][c];
  if (p?.color === playerColor) {
    if (p.frozenTurns > 0) {
      logMsg(`🎙️ That piece is frozen listening to PawnCast this turn!`);
      selected = { r, c };
      validMoves = [];
    } else {
      selected = { r, c };
      validMoves = getPseudoMoves(r, c);
    }
  } else {
    selected = null;
    validMoves = [];
  }
  renderAll();
}
function renderInventory() {
  document.getElementById('box-slot-count').textContent = `${save.equippedBox.length}/${save.boxSlots}`;
  const eqBoxBar = document.getElementById('eq-box-bar');
  eqBoxBar.innerHTML = '';
  if (!save.equippedBox.length) {
    eqBoxBar.innerHTML = `<span style="font-size:0.7rem; color:var(--muted);">Empty slots — tap below to equip</span>`;
  } else {
    save.equippedBox.forEach((id, idx) => {
      const def = BOX_CATALOG[id];
      const tag = document.createElement('button');
      tag.className = `r-${def.rarity}`;
      tag.textContent = `✕ ${def.icon} ${def.name}`;
      tag.onclick = () => removeEquipBox(idx);
      eqBoxBar.appendChild(tag);
    });
  }

  const boxList = document.getElementById('inv-box-list');
  boxList.innerHTML = '';
  const allBox = Object.values(BOX_CATALOG);
  const discBox = allBox.filter(d => (save.ownedBox[d.id] || 0) > 0);
  discBox.forEach(def => {
    const owned = save.ownedBox[def.id] || 0;
    const eq = save.equippedBox.filter(x => x === def.id).length;
    const row = document.createElement('div');
    row.style.cssText = 'display:flex; gap:5px; align-items:stretch;';

    const btn = document.createElement('button');
    btn.className = `abil-btn r-${def.rarity}`;
    btn.style.flex = '1';
    btn.disabled = eq >= owned || save.equippedBox.length >= save.boxSlots;
    btn.innerHTML = `<div><strong>${def.icon} ${def.name}</strong> <small>[${def.rarity}]</small><div style="font-size:0.7rem; color:var(--muted);">${def.desc}</div></div><span style="white-space:nowrap; font-size:0.72rem; margin-left:6px;">Eq: ${eq}/${owned}</span>`;
    btn.onclick = () => addEquipBox(def.id);
    row.appendChild(btn);

    if (owned > 1) {
      const sellBtn = document.createElement('button');
      sellBtn.className = 'gold-btn';
      sellBtn.style.cssText = 'white-space:nowrap; font-size:0.72rem; padding:4px 8px;';
      sellBtn.textContent = `💰 +${def.sell}`;
      sellBtn.title = `Sell 1 duplicate for ${def.sell} Gelo`;
      sellBtn.onclick = () => sellDuplicateBox(def.id);
      row.appendChild(sellBtn);
    }
    boxList.appendChild(row);
  });
  if (allBox.length - discBox.length > 0) {
    const m = document.createElement('div');
    m.className = 'mystery-footer';
    m.textContent = `❓ ${allBox.length - discBox.length} Undiscovered Box Abilities — Unbox in Shop!`;
    boxList.appendChild(m);
  }

  const pSel = document.getElementById('piece-selector');
  pSel.innerHTML = '';
  ['P', 'R', 'N', 'B', 'Q', 'K'].forEach(pt => {
    const b = document.createElement('button');
    b.className = invSelectedPiece === pt ? 'active-tab' : '';
    b.textContent = `${PIECE_META[pt].w} ${PIECE_META[pt].name}`;
    b.onclick = () => { invSelectedPiece = pt; renderInventory(); };
    pSel.appendChild(b);
  });

  const maxSlots = save.pieceSlots[invSelectedPiece];
  const eqList = save.equippedEnchants[invSelectedPiece];
  document.getElementById('piece-slot-info').textContent = `${PIECE_META[invSelectedPiece].name} Slots: ${eqList.length} / ${maxSlots}`;
  const eqEnchBar = document.getElementById('eq-enchant-bar');
  eqEnchBar.innerHTML = '';
  if (!eqList.length) {
    eqEnchBar.innerHTML = `<span style="font-size:0.7rem; color:var(--muted);">No enchants equipped</span>`;
  } else {
    eqList.forEach((eid, idx) => {
      const def = ENCHANT_CATALOG.find(e => e.id === eid);
      const tag = document.createElement('button');
      tag.className = `r-${def.rarity}`;
      tag.textContent = `✕ ${def.name}`;
      tag.onclick = () => removeEquipEnchant(idx);
      eqEnchBar.appendChild(tag);
    });
  }

  const enchList = document.getElementById('inv-enchant-list');
  enchList.innerHTML = '';
  const allEnch = ENCHANT_CATALOG.filter(e => e.piece === invSelectedPiece);
  const discEnch = allEnch.filter(e => (save.ownedEnchants[e.id] || 0) > 0);
  discEnch.forEach(def => {
    const owned = save.ownedEnchants[def.id] || 0;
    const eq = eqList.filter(x => x === def.id).length;
    const row = document.createElement('div');
    row.style.cssText = 'display:flex; gap:5px; align-items:stretch;';

    const btn = document.createElement('button');
    btn.className = `abil-btn r-${def.rarity}`;
    btn.style.flex = '1';
    btn.disabled = eq >= owned || eqList.length >= maxSlots;
    btn.innerHTML = `<div><strong>${def.name}</strong> <small>[${def.rarity}]</small><div style="font-size:0.7rem; color:var(--muted);">${def.desc}</div></div><span style="white-space:nowrap; font-size:0.72rem; margin-left:6px;">Eq: ${eq}/${owned}</span>`;
    btn.onclick = () => addEquipEnchant(def.id);
    row.appendChild(btn);

    if (owned > 1) {
      const sellBtn = document.createElement('button');
      sellBtn.className = 'gold-btn';
      sellBtn.style.cssText = 'white-space:nowrap; font-size:0.72rem; padding:4px 8px;';
      sellBtn.textContent = `💰 +${def.sell}`;
      sellBtn.title = `Sell 1 duplicate for ${def.sell} Gelo`;
      sellBtn.onclick = () => sellDuplicateEnchant(def.id);
      row.appendChild(sellBtn);
    }
    enchList.appendChild(row);
  });
  if (allEnch.length - discEnch.length > 0) {
    const m = document.createElement('div');
    m.className = 'mystery-footer';
    m.textContent = `❓ ${allEnch.length - discEnch.length} Undiscovered ${PIECE_META[invSelectedPiece].name} Enchants — Roll Tomes in Shop!`;
    enchList.appendChild(m);
  }
}
function switchView(name) {
  document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
  ['play', 'inv', 'shop'].forEach(t => {
    document.getElementById(`tab-${t}`).classList.toggle('active-tab', t === name);
    document.getElementById(`mtab-${t}`).classList.toggle('active-tab', t === name);
  });
  document.getElementById(`view-${name}`).classList.add('active');
  if (name === 'inv') renderInventory();
  if (name === 'play') renderAll();
}
function selectBot(botKey) {
  currentBot = botKey;
  document.querySelectorAll('.bot-btn').forEach(b => b.classList.remove('active-tab'));
  document.getElementById(`bot-${botKey}`).classList.add('active-tab');
  startNewGame();
}
function grantDebugGelo() { save.gelo += 500; commitSave(); }function resetSave() {
  localStorage.removeItem('illess_save_v5');
  save = structuredClone(DEFAULT_SAVE);
  commitSave();
  renderInventory();
  startNewGame();
}

applyUiMode();
commitSave();
startNewGame();


