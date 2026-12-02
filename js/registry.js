// Every trainer the app knows about. `ready: false` trainers show as
// "coming" until their stage of the build is done.
//
// keys / prefixes: the trainer's own saved data in this browser. The shell
// copies these to your account after each session and restores them on your
// other devices, so each trainer picks up where you left it.
//
// climb: the trainer's own trail. Levels are mapped onto it from `from`
// (the base) to `to` (the summit), with camps in between.

// Syllogimous's tiers, in order (its score ÷ 100 gives the tier number).
const SYL_TIERS = ['Peasant', 'Turnip Farmer', 'Hedge Wizard', 'Apprentice', 'Squire', 'Adept', 'Scholar', 'Expert',
  'Genius', 'Visionary', 'Oracle', 'Sage', 'Philosopher', 'Mystic', 'Transcendent', 'Ascendant', 'Paragon', 'Archon',
  'Empyrean', 'Demiurge', 'Aeon', 'Eidolon', 'Numen', 'Ineffable', 'Absolute'];

export const TRAINERS = [
  {
    id: 'exec-nback',
    name: 'Executive N-back',
    short: 'Exec N-back',
    blurb: 'Press when the item is the one that comes right after the item N steps back.',
    url: 'trainers/exec-nback/index.html?v=5.0',
    ready: true,
    keys: ['mb.exec.settings', 'mb.exec.telemetry'],
    prefixes: [],
    levelLabel: (v) => `${v}-back`,
    climb: { from: 1, to: 10, camps: [3, 5, 7], unit: '-back' },
  },
  {
    id: 'relational-nback',
    name: 'Relational N-back',
    short: 'Relational N-back',
    blurb: 'Judge which way a marker moved in a 3D grid, compared with N steps back, up a ladder of milestones.',
    url: 'trainers/relational-nback/index.html?v=5.0',
    ready: true,
    keys: [],
    prefixes: ['rnb.', 'rnb_'],
    levelLabel: (v) => `Milestone ${v}`,
    climb: { from: 1, to: 155, camps: [25, 60, 100], unit: '' },
  },
  {
    id: 'syllogimous',
    name: 'Syllogimous',
    short: 'Syllogimous',
    blurb: 'Read the premises, then judge, choose or build the conclusion. 62 question types, from syllogisms to spatial worlds.',
    url: 'trainers/syllogimous/index.html?v=5.0',
    ready: true,
    keys: [],
    prefixes: ['SYL_', 'syllogimous-', 'darkmode'],
    levelLabel: (v) => SYL_TIERS[v - 1] || `Tier ${v}`,
    climb: { from: 1, to: 25, camps: [5, 10, 15, 20], unit: '' },
  },
  {
    id: 'cct',
    name: 'CCT',
    short: 'CCT',
    blurb: 'Type the result of combining each spoken number with the one N back, before the next one arrives.',
    url: 'trainers/cct/index.html?v=5.0',
    ready: true,
    keys: [],
    prefixes: ['mp_', 'cct_'],
    levelLabel: (v) => `Level ${v}`,
    climb: { from: 0, to: 150, camps: [30, 60, 90, 120], unit: '' },
  },
  {
    id: 'aposner',
    name: 'aPOSNER',
    short: 'aPOSNER',
    blurb: 'Combine each spoken digit with the one N back using the + or − shown, and pick the answer from four tiles.',
    url: 'trainers/aposner/index.html?v=5.0',
    ready: true,
    keys: [],
    prefixes: ['aposner.', 'chimera.aposner.'],
    levelLabel: (v) => `Level ${v}`,
    climb: { from: 0, to: 150, camps: [30, 60, 90, 120], unit: '' },
  },
  {
    id: 'semantic-ltmr',
    name: 'Semantic LTMR',
    short: 'Semantic LTMR',
    blurb: 'Same or different, by the rule shown: meaning, category, part–whole, cross sum, modulo and more.',
    url: 'trainers/semantic-ltmr/index.html?v=5.0',
    ready: true,
    keys: [],
    prefixes: ['mb_sem_ltmr'],
    levelLabel: (v) => `Level ${v}`,
    climb: { from: 1, to: 20, camps: [5, 10, 15], unit: '' },
  },
];

export const byId = (id) => TRAINERS.find((t) => t.id === id);

// Snapshot of a trainer's own saved data, as { key: rawString }.
export function snapshotTrainer(t) {
  const out = {};
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i);
    if (t.keys.includes(k) || t.prefixes.some((p) => k.startsWith(p))) out[k] = localStorage.getItem(k);
  }
  return out;
}

// Replace a trainer's saved data with a snapshot from another device.
export function restoreTrainer(t, snap) {
  const remove = [];
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i);
    if ((t.keys.includes(k) || t.prefixes.some((p) => k.startsWith(p))) && !(k in snap)) remove.push(k);
  }
  remove.forEach((k) => localStorage.removeItem(k));
  for (const [k, v] of Object.entries(snap)) {
    try { localStorage.setItem(k, v); } catch { /* storage full: keep what fits */ }
  }
}
