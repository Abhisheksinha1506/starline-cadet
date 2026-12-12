'use strict';
const DATA = {
  world: { W: 960, H: 720, starN: 140 },
  // SP ships: Starling, Stormbolt; MP: Veyl, Talon, Rakh, Sky Adder; Palestar special.
  ships: {
    starling: { name: 'Starling', faction: 'Earth Coalition', hp: 100, speed: 4.4, turn: 0.16, dmg: 9, rof: 7, desc: 'Earth Coalition frontline fighter' },
    stormbolt: { name: 'Stormbolt', faction: 'Earth Coalition', hp: 140, speed: 3.9, turn: 0.13, dmg: 14, rof: 5, desc: 'Heavy Earth Coalition strike craft' },
    veyl: { name: 'Veyl', faction: 'Velari', hp: 85, speed: 4.9, turn: 0.20, dmg: 8, rof: 8, desc: 'Velari interceptor — fast and agile' },
    talon: { name: 'Talon', faction: 'Aurelian', hp: 110, speed: 4.2, turn: 0.15, dmg: 10, rof: 7, desc: 'Aurelian balanced warship fighter' },
    rakh: { name: 'Rakh', faction: 'Korrin', hp: 95, speed: 4.6, turn: 0.17, dmg: 9, rof: 7, desc: 'Korrin nimble strike fighter' },
    serpent: { name: 'Sky Adder', faction: 'Skarn', hp: 130, speed: 3.7, turn: 0.12, dmg: 13, rof: 6, desc: 'Skarn heavy gunship' },
    palestar: { name: 'Palestar', faction: 'Oracle', hp: 60, speed: 5.4, turn: 0.22, dmg: 6, rof: 10, special: true, desc: 'Legendary — special case ship' },
  },
  ranks: ['Pilot', 'Flight Leader', 'Squadron Leader', 'Commander', 'Captain', 'Fleet Admiral'],
  rankKills: [8, 20, 36, 56, 80, 120], // kills needed to advance
  enemyFactions: ['Duskborn', 'Velari Raiders', 'Aurelian Privateers', 'Bandit Coalition'],
  capitalShips: ['Destroyer', 'Cruiser', 'Dreadnought'],
  texts: {
    title: 'STARLINE CADET',
    sub: 'From cadet to capital ship killer',
    select: 'SELECT YOUR SHIP',
    mission: 'MISSION: patrol the Starline sector. Destroy raiders to earn promotion.',
    win: 'MISSION COMPLETE — promotion confirmed',
    dead: 'SHIP DESTROYED',
  },
};
if (typeof module !== 'undefined') module.exports = DATA;
