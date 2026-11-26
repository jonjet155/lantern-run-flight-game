// config.js — every tuning number and the whole palette in one place.
// Nothing in here draws anything; render.js reads these values.
export const CFG = {
  canvas: { width: 1280, height: 800 },
  // Flight model
  speedMinKn: 55, speedMaxKn: 190, speedCruiseKn: 120,
  climbRate: 46,          // m/s of vertical speed at full climb input
  descendRate: 52,
  throttleStep: 55,       // %/s while a throttle key is held
  fuelCapacity: 100,
  fuelBurnCruise: 0.55,   // %/s at cruise throttle, low altitude
  fuelBurnHighAlt: 1.15,  // %/s above the mist line (no lantern guidance)
  fuelBurnBoost: 0.35,    // %/s while riding a lantern ring boost
  mistLineM: 260,         // above this: no lantern light, fuel burns faster
  canopyTopM: 150,        // below this: under the lantern canopy
  ringBoostKn: 26,        // extra knots per ring chained
  ringBoostSeconds: 4,
  damageMax: 3,           // hull hearts
  // Landing score weights (Pilotwings-style, out of 250)
  landingWeights: { accuracy: 50, time: 20, angle: 20, centreline: 10 },
  landingPerfectMin: 230, // total score that earns PERFECT
  // World layout (world x in metres, sea level y = 0 altitude)
  isleSpacingM: 1500,
  runwayLengthM: 320,
  // Storm nights
  gustMax: 22,            // m/s vertical shove from a gust
  rainDrops: 220,
};

export const PALETTE = {
  skyTop: '#070d24', skyMid: '#0d1b3d', skyLow: '#1b2f57',
  seaDeep: '#081426', seaGlow: '#123a5e', moon: '#ffe9a8',
  lanternGold: '#ffb52e', lanternWarm: '#ff7a2e', lanternGlow: '#ffd97a',
  island: '#0a1420', islandLit: '#2a1f10',
  planeBody: '#e8dcc0', planeTrim: '#c94f2e', planeGlass: '#9fd8e8',
  hudBack: 'rgba(4,10,24,0.78)', hudAmber: '#ffc44d', hudCyan: '#7fe3ff',
  hudWhite: '#f4f1e4', hudRed: '#ff5a4d', hudGreen: '#7dffa8',
  runwayGlow: '#7fe3ff', spray: '#cfeeff',
};

export const ISLE_NAMES = ['Ember Quay', 'Lantern Rock', 'Moth Cove', 'Bell Strand', 'Foxlight Isle', 'Candle Head'];

export const PLANES = [
  { id: 'skiff', name: 'Dawn Skiff', role: 'Amphibian courier', speed: 120, fuel: 100, handling: 1.0, note: 'Balanced. Pontoons forgive a firm touchdown.' },
  { id: 'gull', name: 'Gull Biplane', role: 'Light stunt biplane', speed: 150, fuel: 78, handling: 1.35, note: 'Fast and nimble, thirsty. Ring chains last longer.' },
  { id: 'ember', name: 'Ember Flying Boat', role: 'Heavy festival lifter', speed: 98, fuel: 132, handling: 0.8, note: 'Slow, steady, huge tank. Carries glass lanterns safely.' },
];

export const UPGRADES = [
  { id: 'lights', name: 'Landing Lights', cost: 120, effect: 'Runway glows 40% brighter at night' },
  { id: 'tank', name: 'Long-Range Tank', cost: 200, effect: '+30 fuel capacity' },
  { id: 'wings', name: 'Storm Wings', cost: 260, effect: 'Gusts shove you half as far' },
  { id: 'pontoons', name: 'Soft Pontoons', cost: 150, effect: 'Hard landings hurt one heart less' },
  { id: 'sails', name: 'Storm Sails', cost: 180, effect: '+12 knots in storm nights' },
  { id: 'compass', name: 'Brass Compass', cost: 90, effect: 'Heading strip shows the next ring' },
  { id: 'radio', name: 'Dock Radio', cost: 110, effect: 'Docks call out wind before you land' },
  { id: 'heater', name: 'Cabin Heater', cost: 80, effect: 'No fog on the glass in cold rain' },
  { id: 'hull', name: 'Reinforced Hull', cost: 240, effect: '+1 damage heart' },
  { id: 'prop', name: 'Fast Propeller', cost: 220, effect: '+15 knots top speed' },
  { id: 'net', name: 'Cargo Net', cost: 100, effect: 'Glass lanterns survive a firm landing' },
  { id: 'goggles', name: 'Night Goggles', cost: 160, effect: 'Lantern rings visible through rain' },
];

export const CARGO = [
  { id: 'lanterns', name: 'Glass Lanterns', fragile: true, pay: 250 },
  { id: 'letters', name: 'Festival Letters', fragile: false, pay: 120 },
  { id: 'medicine', name: 'Island Medicine', fragile: false, pay: 210 },
  { id: 'cakes', name: 'Festival Cakes', fragile: false, pay: 160 },
  { id: 'shells', name: 'Firework Shells', fragile: true, pay: 280 },
  { id: 'maps', name: 'Star Maps', fragile: false, pay: 140 },
  { id: 'tea', name: 'Ember Tea', fragile: false, pay: 130 },
  { id: 'spares', name: 'Spare Parts', fragile: false, pay: 170 },
];
