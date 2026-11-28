/* ==========================================================================
   ai.js — The computer opponent's BRAIN.

   This is the file to edit next week. The rest of the game only ever calls
   chooseComputerAction(), so you can make the computer as clever as you
   like without touching the rules or the interface.

   The contract:
     INPUT   state         — the current game state (see game.js)
             legalActions  — the list of every action the computer may take
                             right now, e.g. [{type:'charge'},
                             {type:'claim', index:5, cost:2}, ...]
             rng           — (optional) a function returning a number in
                             [0, 1). Defaults to Math.random. The tests pass
                             a seeded one so results are repeatable.
     OUTPUT  { action, explanation }
             action        — MUST be one of the entries in legalActions
             explanation   — a short sentence shown to the player

   Version 1: pick uniformly at random from all legal actions.
   ========================================================================== */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.ChargeClaimAI = factory();
  }
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  function chooseComputerAction(state, legalActions, rng) {
    rng = rng || Math.random;
    if (!legalActions || legalActions.length === 0) {
      throw new Error('The computer has no legal actions to choose from.');
    }

    const pick = Math.floor(rng() * legalActions.length);
    const action = legalActions[pick];

    // Build a one-line explanation of what the menu looked like.
    const claimCount = legalActions.filter(a => a.type === 'claim').length;
    const couldCharge = legalActions.some(a => a.type === 'charge');
    const menu = (couldCharge ? 'charge + ' : '') +
      claimCount + ' claim' + (claimCount === 1 ? '' : 's');
    const explanation =
      'Picked at random from ' + legalActions.length + ' legal action' +
      (legalActions.length === 1 ? '' : 's') + ' (' + menu + ').';

    return { action, explanation, strategy: 'random' };
  }

  return { chooseComputerAction };
}));
