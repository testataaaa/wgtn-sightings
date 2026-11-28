// Shared lists. Keep in sync with the SPECIES list in site/index.html.
export const SPECIES = {
  orca: { name: 'Orca', group: 'orca' },
  humpback: { name: 'Humpback whale', group: 'whales' },
  southern_right: { name: 'Southern right whale', group: 'whales' },
  blue: { name: 'Blue whale', group: 'whales' },
  sperm: { name: 'Sperm whale', group: 'whales' },
  pilot: { name: 'Pilot whale', group: 'whales' },
  whale_unknown: { name: 'Whale (species unsure)', group: 'whales' },
  common_dolphin: { name: 'Common dolphin', group: 'dolphins' },
  bottlenose: { name: 'Bottlenose dolphin', group: 'dolphins' },
  dusky: { name: 'Dusky dolphin', group: 'dolphins' },
  hectors: { name: "Hector's dolphin", group: 'dolphins' },
  dolphin_unknown: { name: 'Dolphin (species unsure)', group: 'dolphins' },
  leopard_seal: { name: 'Leopard seal', group: 'other' },
  other: { name: 'Other marine mammal', group: 'other' },
};

export const BEHAVIOURS = [
  'Travelling', 'Feeding or hunting', 'Resting or milling',
  'Breaching or tail-slapping', 'Bow-riding', 'Close to shore',
];

export const DIRECTIONS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW', 'Milling'];

export const DIRECTION_WORDS = {
  N: 'north', NE: 'north-east', E: 'east', SE: 'south-east',
  S: 'south', SW: 'south-west', W: 'west', NW: 'north-west', Milling: 'milling around',
};

// Wellington region, Kapiti to Turakirae. Sightings outside this box are rejected.
export const BOUNDS = { south: -41.65, north: -40.75, west: 174.35, east: 175.45 };
