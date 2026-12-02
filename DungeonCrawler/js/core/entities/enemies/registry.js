import { actSlime } from './slime.js';
import { actSpellcaster } from './spellcaster.js';
import { actGremlin } from './gremlin.js';

// Data-driven enemy registry. Adding an enemy = entry here + behaviour + sprite.
export const ENEMY_BEHAVIOURS = Object.freeze({
    slime: actSlime,
    spellcaster: actSpellcaster,
    gremlin: actGremlin,
});

export function createEnemy(id, type, x, y, balance) {
    const stats = balance.enemies[type];
    if (!stats || !ENEMY_BEHAVIOURS[type]) {
        throw new Error(`Unknown enemy type: ${type}`);
    }
    return {
        id,
        type,
        name: stats.name,
        x,
        y,
        hp: stats.hp,
        maxHp: stats.hp,
        move: stats.move,
        xp: stats.xp,
        beamDamage: stats.beamDamage ?? 0,
        meleeDamage: stats.meleeDamage ?? 0,
        aim: null,
        isBoss: !!stats.isBoss,
    };
}
