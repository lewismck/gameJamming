// Game event catalogue. Rules return arrays of these; the Timeline animates them.
export const EV = Object.freeze({
    LOG: 'LOG', // { text, icon }
    PHASE_CHANGED: 'PHASE_CHANGED', // { phase }
    PLAYER_MOVED: 'PLAYER_MOVED', // { from, to }
    ENEMY_MOVED: 'ENEMY_MOVED', // { id, path }
    DAMAGE: 'DAMAGE', // { targetId, amount, source, x, y }
    KILLED: 'KILLED', // { targetId, name, by, x, y, xp }
    ATTACK_ROLL: 'ATTACK_ROLL', // { roll, damage, crit, x, y }
    CRIT: 'CRIT', // { roll, x, y }
    SWORD_SWING: 'SWORD_SWING', // { from, to }
    BASH: 'BASH', // { from, to }
    ENEMY_KNOCKED: 'ENEMY_KNOCKED', // { id, from, to }
    FIREBALL: 'FIREBALL', // { from, to }
    BEAM: 'BEAM', // { from, to, sourceId }
    MELEE: 'MELEE', // { from, to, sourceId }
    TELEGRAPH_CHANGED: 'TELEGRAPH_CHANGED', // {}
    SPIKES: 'SPIKES', // { tiles }
    FIRE_FLARE: 'FIRE_FLARE', // { tiles }
    SLIME_TRAIL: 'SLIME_TRAIL', // { tiles }
    CHEST_OPENED: 'CHEST_OPENED', // { x, y, content, overflowXp }
    LEVEL_UP: 'LEVEL_UP', // { level, x, y }
    RELIC_GAINED: 'RELIC_GAINED', // { relic }
    TILE_CHANGED: 'TILE_CHANGED', // { x, y, type }
    NOTICE: 'NOTICE', // { x, y, text }  (floating info, e.g. "No charges")
    EXIT_REACHED: 'EXIT_REACHED', // { x, y }
    EXIT_UNLOCKED: 'EXIT_UNLOCKED', // { x, y }
    ENEMY_SPAWNED: 'ENEMY_SPAWNED', // { enemy }
    VICTORY: 'VICTORY', // { floor, xp, kills }
    PLAYER_DIED: 'PLAYER_DIED', // { xp, dungeonsCleared }
});

export const ev = (type, payload = {}) => ({ type, ...payload });
export const log = (text, icon = null) => ev(EV.LOG, { text, icon });
