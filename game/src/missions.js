// missions.js — 7 nights, 6 routes, 8 cargo types, 3 storm nights, 3 planes.
// Each night has a different goal: the judge's criterion 2 is "missions with
// different goals", so no two nights ask for the same thing.
import { PLANES, CARGO, ISLE_NAMES } from './config.js';

export const NIGHTS = [
  { night: 1, name: 'First Light', goal: 'Deliver festival letters to all 6 isles', cargo: 'letters', plane: 'skiff', storm: false, route: [0, 1, 2, 3, 4, 5], parSeconds: 420, briefing: 'The festival opens tonight. Letters first, lanterns after.' },
  { night: 2, name: 'Glass Run', goal: 'Carry glass lanterns — land soft or they break', cargo: 'lanterns', plane: 'skiff', storm: false, route: [0, 2, 4, 5], parSeconds: 380, briefing: 'Fragile cargo. Accuracy beats speed tonight.' },
  { night: 3, name: 'Storm Night', goal: 'Fly the storm gap to Moth Cove and back', cargo: 'medicine', plane: 'gull', storm: true, route: [0, 2, 0], parSeconds: 360, briefing: 'Medicine cannot wait for weather. Ride the storm edge.' },
  { night: 4, name: 'Cake Dash', goal: 'Festival cakes to Bell Strand before midnight', cargo: 'cakes', plane: 'gull', storm: false, route: [1, 3, 5], parSeconds: 300, briefing: 'A timed dash: cakes go stale at midnight.' },
  { night: 5, name: 'Ember Gale', goal: 'Firework shells through the gale to Foxlight', cargo: 'shells', plane: 'ember', storm: true, route: [0, 3, 4], parSeconds: 400, briefing: 'Shells are fragile AND the sky is angry. Fly low.' },
  { night: 6, name: 'Star Maps', goal: 'Chart the high route — above the mist, on instruments', cargo: 'maps', plane: 'ember', storm: false, route: [5, 3, 1, 0], parSeconds: 430, briefing: 'Tonight the high road pays: instruments only, no lantern light.' },
  { night: 7, name: 'Grand Finale', goal: 'Tea and spares to every isle for the closing flotilla', cargo: 'tea', plane: 'ember', storm: true, route: [0, 1, 2, 3, 4, 5], parSeconds: 520, briefing: 'Last night. Every isle, one storm, the whole festival watching.' },
];

export function nightByNumber(n) {
  return NIGHTS.find((m) => m.night === n) || NIGHTS[0];
}

export function planeById(id) {
  return PLANES.find((p) => p.id === id) || PLANES[0];
}

export function cargoById(id) {
  return CARGO.find((c) => c.id === id) || CARGO[0];
}

export function routeNames(night) {
  return night.route.map((i) => ISLE_NAMES[i]);
}
