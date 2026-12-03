// Rig metadata for the supplied transparent avatar body-part pack.
// Values are in world pixels; each layer texture is exported at 2x scale and
// displayed at 0.5 so the whole character is ~92px tall at 1x zoom.
export const CHAR_RIG = {
  ranger:  { bodyY: 5.33,  headY: -30.31, legX: 4.52, legTop: 17.11, legH: 31.16, combined: false },
  desert:  { bodyY: 7.53,  headY: -27.38, legX: 4.72, legTop: 11.81, legH: 37.65, combined: false },
  stealth: { bodyY: 8.43,  headY: -27.89, legX: 5.16, legTop: 11.48, legH: 38.20, combined: false },
  crimson: { bodyY: 5.51,  headY: -28.99, legX: 4.33, legTop: 15.59, legH: 34.60, combined: false },
  inferno: { bodyY: 16.21, headY: -28.73, legX: 0.00, legTop: 0.00,  legH: 0.00,  combined: true  },
  santa:   { bodyY: 6.00,  headY: -28.42, legX: 4.87, legTop: 15.33, legH: 35.67, combined: false },
  panda:   { bodyY: 6.05,  headY: -29.60, legX: 4.55, legTop: 15.39, legH: 33.17, combined: false },
  zombie:  { bodyY: 6.27,  headY: -28.55, legX: 4.63, legTop: 16.08, legH: 35.38, combined: false },
};

export const CHARACTERS = [
  { id: 'ranger',  name: 'Ranger' },
  { id: 'desert',  name: 'Desert' },
  { id: 'stealth', name: 'Stealth' },
  { id: 'crimson', name: 'Crimson' },
  { id: 'inferno', name: 'Inferno' },
  { id: 'santa',   name: 'Santa' },
  { id: 'panda',   name: 'Panda' },
  { id: 'zombie',  name: 'Zombie' },
];

export const CHAR_IDS = CHARACTERS.map((c) => c.id);

export function charPreviewSrc(id) {
  return `assets/custom/chars/${CHAR_RIG[id] ? id : 'ranger'}/preview.png`;
}
