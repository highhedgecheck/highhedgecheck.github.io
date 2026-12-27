/*
  High Hedge Check: the calculation.

  This one file does every sum on the site. The calculator, the "Run all checks"
  button and tools/run-checks.js all use it.

  Method: "Hedge height and light loss", published on GOV.UK. Section numbers
  below (s.) refer to it. Lines marked "our reading" are ours, not the guide's.

  Units: metres and square metres. Directions are degrees clockwise from north.
  Nothing is rounded here. Round only when showing a figure to a person.
*/
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Hedge = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var MIN_HEIGHT = 2;      // The answer is never lower than this (s.3)
  var GROWING_MARGIN = 1;  // "Close" means up to 1 m below the answer (s.2)
  var TINY = 1e-9;         // Allows for how computers store decimals

  // Direction faced when looking from the garden to the hedge (s.4.2, Table 1)
  var POINTS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  var FACTORS = [0.65, 0.55, 0.40, 0.30, 0.25, 0.25, 0.35, 0.50];

  function bearingOf(direction) {
    var i = POINTS.indexOf(direction);
    if (i === -1) throw new Error('Unknown direction: ' + direction);
    return i * 45;
  }

  // The guide allows directions between the eight points.
  // A straight line between the two nearest factors is our reading.
  function directionFactor(bearing) {
    var steps = (((bearing % 360) + 360) % 360) / 45;
    var lower = Math.floor(steps);
    var part = steps - lower;
    return FACTORS[lower % 8] * (1 - part) + FACTORS[(lower + 1) % 8] * part;
  }

  // Effective depth (s.4.1): the garden's length, or area / hedge length.
  // Hedge beyond the width of the garden does not count.
  function gardenDepth(garden) {
    if (garden.area === undefined) return garden.depth;
    var length = garden.hedgeLength;
    if (garden.width !== undefined) length = Math.min(length, garden.width);
    return garden.area / length;
  }

  // Garden (s.4): depth x factor, plus setback, less any height the hedge gains from the ground
  function gardenHeight(garden) {
    var bearing = garden.bearing !== undefined ? garden.bearing : bearingOf(garden.direction);
    var setback = garden.setback || 0;
    return gardenDepth(garden) * directionFactor(bearing) +
      (setback > 1 ? setback : 0) -        // more than 1 m (s.4.3.1)
      (garden.hedgeBaseHigherBy || 0);     // s.4.3.2
  }

  // Winter sun rule (s.5.3 and s.5.4): the window faces less than 30 degrees south
  // of due east or west, and the hedge is to its south.
  // Working this out from two directions is our reading.
  function winterSunApplies(windowFacing, hedgeBearing) {
    var facesEastOrWest = (windowFacing >= 90 && windowFacing < 120) ||
      (windowFacing > 240 && windowFacing <= 270);
    return facesEastOrWest && hedgeBearing > 90 && hedgeBearing < 270;
  }

  // Window (s.5). position is 'opposite', 'side' or '45'.
  function windowHeight(win) {
    var setback = win.setback || 0;
    var distance = win.distance + (setback >= 1 ? setback : 0);  // at least 1 m (s.5.5)
    var winterSun = win.winterSun;
    if (winterSun === undefined) {
      winterSun = win.windowFacing !== undefined &&
        winterSunApplies(win.windowFacing, win.hedgeBearing);
    }
    var height;
    if (win.position === 'opposite' || winterSun) height = distance / 2 + 1;
    else if (win.position === 'side') height = distance + 1;
    else if (win.position === '45') height = 2 * distance / 3 + 1;
    else throw new Error('Unknown window position: ' + win.position);
    return height + (win.floorHeight || 0) - (win.hedgeBaseHigherBy || 0);
  }

  // Three outcomes (s.2). The exact cut-off points are our reading.
  function bandFor(currentHeight, answer) {
    if (currentHeight <= MIN_HEIGHT) return 'not-high';
    if (currentHeight > answer + TINY) return 'above';
    if (currentHeight >= answer - GROWING_MARGIN - TINY) return 'margin';
    return 'below';
  }

  // The whole method (s.3): work out each part, take the lowest, never below 2 m
  function check(input) {
    var result = {};
    var heights = [];
    var garden = input.garden;
    if (garden) {
      result.depth = gardenDepth(garden);
      if (garden.direction !== undefined || garden.bearing !== undefined) {
        result.garden = gardenHeight(garden);
        heights.push(result.garden);
      }
    }
    if (input.windows && input.windows.length) {
      result.windows = input.windows.map(windowHeight);
      heights = heights.concat(result.windows);
    }
    if (heights.length) {
      result.lowest = Math.min.apply(null, heights);
      result.final = Math.max(MIN_HEIGHT, result.lowest);
    }
    if (input.currentHeight !== undefined) {
      if (result.final !== undefined) result.band = bandFor(input.currentHeight, result.final);
      result.trimLength = 2 * (input.currentHeight - 1);  // side hedges only (s.5.3)
    }
    return result;
  }

  // Rough rule for gaps in a hedge opposite a window (s.7). Not asked in the form.
  function heightWithGaps(input) {
    return input.windowCentre + (input.hedgeHeight - input.windowCentre) * (1 - input.gaps);
  }

  // Homes designed for solar heating (Annex 4). Not asked in the form.
  function solarHomeHeight(input) {
    return input.windowCentre +
      input.distance * Math.tan((70 - input.latitude) * Math.PI / 180);
  }

  return {
    MIN_HEIGHT: MIN_HEIGHT,
    bearingOf: bearingOf,
    directionFactor: directionFactor,
    gardenDepth: gardenDepth,
    winterSunApplies: winterSunApplies,
    check: check,
    heightWithGaps: heightWithGaps,
    solarHomeHeight: solarHomeHeight
  };
});
