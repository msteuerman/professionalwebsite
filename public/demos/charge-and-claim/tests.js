/* ==========================================================================
   tests.js — Automated tests for the rules (game.js) and opponent (ai.js).

   Two ways to run:
     1. Open tests.html in a browser (results appear on the page).
     2. In a terminal:   node tests.js

   No test framework is used. A "test" is a function that throws an Error
   if something is wrong; the tiny harness below catches and reports it.
   ========================================================================== */
(function (root) {
  'use strict';

  const isNode = typeof module === 'object' && module.exports;
  const G  = isNode ? require('./game.js') : root.ChargeClaim;
  const AI = isNode ? require('./ai.js')   : root.ChargeClaimAI;
  const F  = isNode ? require('./format.js') : root.ChargeClaimFormat;
  const H = G.HUMAN, C = G.COMPUTER;

  /* ---------- Tiny test harness ---------- */
  const results = [];
  function test(name, fn) {
    try { fn(); results.push({ name, ok: true }); }
    catch (e) { results.push({ name, ok: false, error: e.message }); }
  }
  function assert(condition, message) {
    if (!condition) throw new Error(message || 'assertion failed');
  }
  function assertEqual(actual, expected, message) {
    if (actual !== expected) {
      throw new Error((message ? message + ': ' : '') +
        'expected ' + JSON.stringify(expected) + ', got ' + JSON.stringify(actual));
    }
  }
  function assertThrows(fn, message) {
    let threw = false;
    try { fn(); } catch (e) { threw = true; }
    if (!threw) throw new Error(message || 'expected an error but none was thrown');
  }

  /* ---------- Helpers ---------- */

  // Build a state from a 16-character picture of the board, read left to
  // right, top to bottom:  H = human square, C = computer square, . = empty
  // e.g. 'H.C.' + '....' + '....' + '....'
  function stateFrom(picture, options) {
    options = options || {};
    const s = G.newGame();
    const chars = picture.replace(/\s|\//g, '');
    if (chars.length !== 16) throw new Error('board picture must have 16 cells');
    for (let i = 0; i < 16; i++) {
      s.board[i] = chars[i] === 'H' ? H : chars[i] === 'C' ? C : null;
    }
    if (options.energy) s.energy = { ...s.energy, ...options.energy };
    if (options.turnsTaken) s.turnsTaken = { ...s.turnsTaken, ...options.turnsTaken };
    if (options.current) s.current = options.current;
    return s;
  }

  // Deterministic random numbers so the random-play tests are repeatable.
  function seededRandom(seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /* ======================= 1. Starting position ======================= */

  test('new game: 3 energy each, human moves first, empty board, 12 turns each', () => {
    const s = G.newGame();
    assertEqual(s.energy[H], 3); assertEqual(s.energy[C], 3);
    assertEqual(s.current, H);
    assert(s.board.every(c => c === null), 'board should be empty');
    assertEqual(G.turnsRemaining(s, H), 12); assertEqual(G.turnsRemaining(s, C), 12);
    assertEqual(s.over, false);
    assertEqual(G.score(s, H), 0); assertEqual(G.score(s, C), 0);
  });

  /* ======================= 2. Energy limits ======================= */

  test('charge adds 2 energy (3 -> 5)', () => {
    const s = G.applyAction(G.newGame(), { type: 'charge' });
    assertEqual(s.energy[H], 5);
    assertEqual(s.energy[C], 3, 'computer energy should be untouched');
  });

  test('charge is capped at 6 (5 -> 6, not 7)', () => {
    const s = stateFrom('................', { energy: { human: 5 } });
    assertEqual(G.applyAction(s, { type: 'charge' }).energy[H], 6);
  });

  test('charging at 6 is not allowed', () => {
    const s = stateFrom('................', { energy: { human: 6 } });
    assertEqual(G.canCharge(s, H), false);
    assert(!G.legalActions(s).some(a => a.type === 'charge'), 'charge must not be listed as legal');
    assertThrows(() => G.applyAction(s, { type: 'charge' }));
  });

  test('energy never goes below 0 or above 6 during 300 random games', () => {
    const rng = seededRandom(42);
    for (let g = 0; g < 300; g++) {
      let s = G.newGame();
      while (!s.over) {
        const acts = G.legalActions(s);
        s = G.applyAction(s, acts[Math.floor(rng() * acts.length)]);
        for (const p of [H, C]) {
          assert(s.energy[p] >= 0 && s.energy[p] <= 6, 'energy out of range: ' + s.energy[p]);
        }
      }
    }
  });

  /* ======================= 3. Claim costs ======================= */

  test('claiming on an empty board costs 1', () => {
    const s = G.newGame();
    for (let i = 0; i < 16; i++) assertEqual(G.claimCost(s, H, i), 1, 'cell ' + i);
  });

  test('each opponent square beside the target adds 1', () => {
    // Computer owns B1 (index 1). Claiming A1 (0) costs 2; C1 (2) costs 2; B2 (5) costs 2.
    const s = stateFrom('.C.. / .... / .... / ....');
    assertEqual(G.claimCost(s, H, 0), 2, 'A1');
    assertEqual(G.claimCost(s, H, 2), 2, 'C1');
    assertEqual(G.claimCost(s, H, 5), 2, 'B2');
  });

  test('diagonal opponent squares do not add cost', () => {
    // Computer owns B2 (index 5). A1 (0), C1 (2), A3 (8), C3 (10) are diagonal.
    const s = stateFrom('.... / .C.. / .... / ....');
    for (const i of [0, 2, 8, 10]) assertEqual(G.claimCost(s, H, i), 1, 'cell ' + i);
    for (const i of [1, 4, 6, 9]) assertEqual(G.claimCost(s, H, i), 2, 'cell ' + i);
  });

  test('a square boxed in by 4 opponent squares costs 5', () => {
    // Target B2 (5); computer owns B1 (1), A2 (4), C2 (6), B3 (9).
    const s = stateFrom('.C.. / C.C. / .C.. / ....');
    assertEqual(G.claimCost(s, H, 5), 5);
  });

  test('your OWN neighboring squares do not add cost', () => {
    const s = stateFrom('HH.. / H... / .... / ....');
    assertEqual(G.claimCost(s, H, 5), 1, 'B2 next to three human squares');
  });

  test('cost is symmetric: the computer pays extra beside HUMAN squares', () => {
    const s = stateFrom('H... / .... / .... / ....', { current: C });
    assertEqual(G.claimCost(s, C, 1), 2);
    assertEqual(G.claimCost(s, C, 4), 2);
    assertEqual(G.claimCost(s, C, 5), 1);
  });

  test('claiming deducts exactly the cost', () => {
    const s = stateFrom('.C.. / .... / .... / ....', { energy: { human: 3 } });
    const next = G.applyAction(s, { type: 'claim', index: 0 }); // costs 2
    assertEqual(next.energy[H], 1);
    assertEqual(next.board[0], H);
    assertEqual(next.history[next.history.length - 1].cost, 2);
  });

  /* ======================= 4. Illegal moves ======================= */

  test('cannot claim an occupied square (yours or theirs)', () => {
    const s = stateFrom('HC.. / .... / .... / ....');
    assertEqual(G.claimCost(s, H, 0), null);
    assertEqual(G.canClaim(s, H, 0), false);
    assertEqual(G.canClaim(s, H, 1), false);
    assertThrows(() => G.applyAction(s, { type: 'claim', index: 0 }));
    assertThrows(() => G.applyAction(s, { type: 'claim', index: 1 }));
  });

  test('cannot claim with insufficient energy', () => {
    // Human has 1 energy; A1 costs 2 because computer owns B1.
    const s = stateFrom('.C.. / .... / .... / ....', { energy: { human: 1 } });
    assertEqual(G.canClaim(s, H, 0), false);
    assert(!G.legalActions(s).some(a => a.type === 'claim' && a.index === 0));
    assertThrows(() => G.applyAction(s, { type: 'claim', index: 0 }));
    // ...but A3 (index 8) costs only 1 and is fine.
    assertEqual(G.canClaim(s, H, 8), true);
  });

  test('cannot claim with 0 energy at all', () => {
    const s = stateFrom('................', { energy: { human: 0 } });
    const acts = G.legalActions(s);
    assertEqual(acts.length, 1, 'only charge should be legal');
    assertEqual(acts[0].type, 'charge');
  });

  test('cannot claim a square that does not exist', () => {
    const s = G.newGame();
    assertThrows(() => G.applyAction(s, { type: 'claim', index: 16 }));
    assertThrows(() => G.applyAction(s, { type: 'claim', index: -1 }));
    assertThrows(() => G.applyAction(s, { type: 'claim', index: 1.5 }));
  });

  test('cannot move out of turn', () => {
    const s = G.newGame(); // human's turn
    assertThrows(() => G.applyAction(s, { type: 'charge' }, C));
  });

  test('unknown action types are rejected', () => {
    assertThrows(() => G.applyAction(G.newGame(), { type: 'teleport' }));
    assertThrows(() => G.applyAction(G.newGame(), null));
  });

  test('applyAction never modifies the original state', () => {
    const s = G.newGame();
    const snapshot = JSON.stringify(s);
    G.applyAction(s, { type: 'claim', index: 3 });
    G.applyAction(s, { type: 'charge' });
    assertEqual(JSON.stringify(s), snapshot);
  });

  test('a player is never left without a legal action while the game is on', () => {
    const rng = seededRandom(7);
    for (let g = 0; g < 300; g++) {
      let s = G.newGame();
      while (!s.over) {
        const acts = G.legalActions(s);
        assert(acts.length > 0, 'no legal actions for ' + s.current);
        s = G.applyAction(s, acts[Math.floor(rng() * acts.length)]);
      }
      assertEqual(G.legalActions(s).length, 0, 'no actions once the game is over');
    }
  });

  /* ======================= 5. Scoring ======================= */

  test('one square = 1 point', () => {
    assertEqual(G.score(stateFrom('H... / .... / .... / ....'), H), 1);
  });

  test('two horizontally adjacent squares = 3 points (2 + 1 pair)', () => {
    assertEqual(G.score(stateFrom('HH.. / .... / .... / ....'), H), 3);
  });

  test('two vertically adjacent squares = 3 points', () => {
    assertEqual(G.score(stateFrom('H... / H... / .... / ....'), H), 3);
  });

  test('two diagonal squares = 2 points (no pair bonus)', () => {
    assertEqual(G.score(stateFrom('H... / .H.. / .... / ....'), H), 2);
  });

  test('a 2x2 block = 8 points (4 squares + 4 pairs), each pair counted once', () => {
    const b = G.scoreBreakdown(stateFrom('HH.. / HH.. / .... / ....'), H);
    assertEqual(b.squares, 4); assertEqual(b.pairs, 4); assertEqual(b.total, 8);
  });

  test('a full row of 4 = 7 points (4 squares + 3 pairs)', () => {
    assertEqual(G.score(stateFrom('HHHH / .... / .... / ....'), H), 7);
  });

  test('an L shape of 3 = 5 points (3 squares + 2 pairs)', () => {
    assertEqual(G.score(stateFrom('H... / HH.. / .... / ....'), H), 5);
  });

  test('opponent squares never count toward your score or pairs', () => {
    const s = stateFrom('HCH. / CHC. / .... / ....');
    assertEqual(G.score(s, H), 3);
    assertEqual(G.score(s, C), 3);
  });

  test('a full board owned by one player = 16 + 24 = 40', () => {
    assertEqual(G.score(stateFrom('HHHH / HHHH / HHHH / HHHH'), H), 40);
  });

  /* ======================= 6. Game endings ======================= */

  test('game ends after 12 turns each (24 moves) with an unfilled board', () => {
    let s = G.newGame();
    let moves = 0;
    // Alternate: claim a cheap square when affordable, otherwise charge.
    // Stop claiming once 10 squares are taken so the board cannot fill.
    while (!s.over) {
      const acts = G.legalActions(s);
      const taken = s.board.filter(c => c !== null).length;
      const claim = taken < 10 ? acts.find(a => a.type === 'claim') : null;
      s = G.applyAction(s, claim || acts.find(a => a.type === 'charge') || acts[0]);
      moves++;
      assert(moves <= 24, 'game ran past 24 moves');
    }
    assertEqual(moves, 24);
    assertEqual(s.turnsTaken[H], 12); assertEqual(s.turnsTaken[C], 12);
    assertEqual(G.turnsRemaining(s, H), 0);
    assert(!G.isBoardFull(s), 'board should not be full in this scenario');
    assertEqual(G.result(s).endedBy, 'turns');
  });

  test('game ends immediately when the board fills, even with turns left', () => {
    // 15 squares taken, one empty at D4 (index 15). Human claims it on turn 9.
    const s = stateFrom('HCHC / CHCH / HCHC / CHC.', {
      energy: { human: 6 }, turnsTaken: { human: 8, computer: 8 },
    });
    assertEqual(s.over, false);
    const next = G.applyAction(s, { type: 'claim', index: 15 });
    assertEqual(next.over, true);
    assertEqual(G.result(next).endedBy, 'board-full');
    assertEqual(next.turnsTaken[H], 9, 'human used only 9 turns');
    assertThrows(() => G.applyAction(next, { type: 'charge' }), 'no moves after the game ends');
  });

  test('the game is over if and only if the board is full or both used 12 turns', () => {
    const rng = seededRandom(99);
    for (let g = 0; g < 300; g++) {
      let s = G.newGame();
      while (!s.over) {
        const acts = G.legalActions(s);
        s = G.applyAction(s, acts[Math.floor(rng() * acts.length)]);
        const shouldBeOver = G.isBoardFull(s) || (s.turnsTaken[H] === 12 && s.turnsTaken[C] === 12);
        assertEqual(s.over, shouldBeOver);
        assert(s.turnsTaken[H] <= 12 && s.turnsTaken[C] <= 12, 'too many turns');
        assert(s.turnsTaken[H] === s.turnsTaken[C] || s.turnsTaken[H] === s.turnsTaken[C] + 1,
          'turns should alternate, human first');
      }
    }
  });

  test('higher score wins; equal scores draw', () => {
    assertEqual(G.result(stateFrom('HH.. / .... / .... / C...')).winner, H);
    assertEqual(G.result(stateFrom('H... / .... / .... / CC..')).winner, C);
    assertEqual(G.result(stateFrom('H... / .... / .... / ...C')).winner, 'draw');
    assertEqual(G.result(stateFrom('................')).winner, 'draw');
  });

  /* ======================= 7. Restart ======================= */

  test('newGame() always returns a fresh, independent state', () => {
    let s = G.newGame();
    s = G.applyAction(s, { type: 'claim', index: 0 });
    s = G.applyAction(s, { type: 'charge' });
    const fresh = G.newGame();
    assertEqual(JSON.stringify(fresh), JSON.stringify(G.newGame()));
    assert(fresh.board.every(c => c === null));
    assertEqual(fresh.energy[H], 3);
    assertEqual(fresh.history.length, 0);
    assert(fresh.board !== s.board, 'must not share the board array');
  });

  /* ======================= 8. Computer opponent ======================= */

  test('the computer always returns one of the legal actions (1000 random states)', () => {
    const rng = seededRandom(2026);
    for (let g = 0; g < 1000; g++) {
      let s = G.newGame();
      // Walk to a random point in a random game.
      const depth = Math.floor(rng() * 20);
      for (let d = 0; d < depth && !s.over; d++) {
        const acts = G.legalActions(s);
        s = G.applyAction(s, acts[Math.floor(rng() * acts.length)]);
      }
      if (s.over || s.current !== C) continue;
      const legal = G.legalActions(s, C);
      const choice = AI.chooseComputerAction(s, legal, rng);
      assert(legal.includes(choice.action), 'computer chose something illegal');
      assertEqual(typeof choice.explanation, 'string');
      G.applyAction(s, choice.action); // must not throw
    }
  });

  test('the computer is deterministic with a seeded rng and covers all options', () => {
    const s = stateFrom('................', { current: C });
    const legal = G.legalActions(s, C); // charge + 16 claims = 17 options
    assertEqual(legal.length, 17);
    const a = AI.chooseComputerAction(s, legal, seededRandom(5)).action;
    const b = AI.chooseComputerAction(s, legal, seededRandom(5)).action;
    assertEqual(JSON.stringify(a), JSON.stringify(b));
    // Over many draws every option should show up at least once.
    const seen = new Set();
    const rng = seededRandom(1);
    for (let i = 0; i < 2000; i++) seen.add(JSON.stringify(AI.chooseComputerAction(s, legal, rng).action));
    assertEqual(seen.size, 17);
  });

  test('the computer refuses an empty action list', () => {
    assertThrows(() => AI.chooseComputerAction(G.newGame(), []));
  });

  /* ======================= 9. Move wording ======================= */

  test('wording: 1 point is singular, other counts are plural', () => {
    assertEqual(F.signedPoints(1), '+1 point');
    assertEqual(F.signedPoints(3), '+3 points');
    assertEqual(F.plural(1, 'square'), '1 square');
    assertEqual(F.plural(0, 'pair'), '0 pairs');
    assertEqual(F.plural(2, 'computer square'), '2 computer squares');
    assertEqual(F.pointsUnit(1), 'pt');
    assertEqual(F.pointsUnit(0), 'pts');
  });

  test('regression: claiming B2 on an empty board reads "+1 point"; claims beside your own squares read "+N points"', () => {
    // The page used to say "+1 points" for the opening claim.
    const gain = (s, i) => G.score(G.applyAction(s, { type: 'claim', index: i }), H) - G.score(s, H);
    assertEqual(F.signedPoints(gain(G.newGame(), 5)), '+1 point', 'B2 opener');
    // Human already owns B2 (5); A2 (4) adds 1 square + 1 pair.
    assertEqual(F.signedPoints(gain(stateFrom('.... / .H.. / .... / ....'), 4)), '+2 points', 'A2 beside B2');
    // Human owns A1 (0) and B2 (5); B1 (1) touches both: 1 square + 2 pairs.
    assertEqual(F.signedPoints(gain(stateFrom('H... / .H.. / .... / ....'), 1)), '+3 points', 'B1 beside A1 and B2');
  });

  /* ---------- Report ---------- */
  const passed = results.filter(r => r.ok).length;
  const failed = results.length - passed;

  if (isNode) {
    for (const r of results) {
      console.log((r.ok ? 'PASS  ' : 'FAIL  ') + r.name + (r.ok ? '' : '\n        -> ' + r.error));
    }
    console.log('\n' + passed + ' passed, ' + failed + ' failed, ' + results.length + ' total');
    process.exitCode = failed ? 1 : 0;
  } else {
    root.ChargeClaimTestResults = { results, passed, failed };
    const list = document.getElementById('results');
    const summary = document.getElementById('summary');
    if (summary) {
      summary.textContent = passed + ' passed, ' + failed + ' failed, ' + results.length + ' total';
      summary.className = failed ? 'fail' : 'pass';
    }
    if (list) {
      for (const r of results) {
        const li = document.createElement('li');
        li.className = r.ok ? 'pass' : 'fail';
        li.textContent = (r.ok ? 'PASS ' : 'FAIL ') + r.name + (r.ok ? '' : ' — ' + r.error);
        list.appendChild(li);
      }
    }
  }
}(typeof self !== 'undefined' ? self : this));
