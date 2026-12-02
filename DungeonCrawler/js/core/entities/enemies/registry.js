import { actSlime } from './slime.js';
import { actSpellcaster } from './spellcaster.js';
import { actGremlin } from './gremlin.js';
import { actArchLich } from './archLich.js';
import { buildEnemyRecord } from './helpers.js';

// Data-driven enemy registry. Adding an enemy = entry here + behaviour + sprite.
export const ENEMY_BEHAVIOURS = Object.freeze({
    slime: actSlime,
    spellcaster: actSpellcaster,
    gremlin: actGremlin,
    archLich: actArchLich,
});

export function createEnemy(id, type, x, y, balance) {
    if (!balance.enemies[type] || !ENEMY_BEHAVIOURS[type]) {
        throw new Error(`Unknown enemy type: ${type}`);
    }
    return buildEnemyRecord(id, type, x, y, balance);
}
