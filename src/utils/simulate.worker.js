// Web Worker — runs season simulation on a separate thread
// so the main thread (and UI) stays completely responsive
import { simulateSeason } from './simulate.js';

self.onmessage = function ({ data: { roster, seed, eraMode } }) {
  const results = simulateSeason(roster, null, seed, eraMode || 'modern');
  self.postMessage(results);
};
