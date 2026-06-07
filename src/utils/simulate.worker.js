// Web Worker — runs season simulation on a separate thread
// so the main thread (and UI) stays completely responsive
import { simulateSeason } from './simulate.js';

self.onmessage = function ({ data: { roster, seed } }) {
  const results = simulateSeason(roster, null, seed);
  self.postMessage(results);
};
