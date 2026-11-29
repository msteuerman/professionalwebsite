/* ==========================================================================
   format.js — Shared wording for counts shown on the page.

   One place decides "1 point" vs "2 points", so the move preview, the
   status line, the move log and the square labels can't disagree.
   Pure functions, no DOM.

   Works in two places:
     - In the browser, as the global object  window.ChargeClaimFormat
     - In Node.js, via  require('./format.js')   (used by tests.js)
   ========================================================================== */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();            // Node.js
  } else {
    root.ChargeClaimFormat = factory();    // Browser
  }
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // plural(1, 'point') -> "1 point";  plural(0, 'pair') -> "0 pairs"
  function plural(n, word) {
    return n + ' ' + word + (n === 1 ? '' : 's');
  }

  // Points a move adds: signedPoints(1) -> "+1 point", signedPoints(3) -> "+3 points"
  function signedPoints(n) {
    return '+' + plural(n, 'point');
  }

  // Short unit for the compact scoreboard: 1 -> "pt", anything else -> "pts"
  function pointsUnit(n) {
    return n === 1 ? 'pt' : 'pts';
  }

  return { plural, signedPoints, pointsUnit };
}));
