import { EV, ev, log } from '../events.js';
import { DIRS4 } from '../grid/Grid.js';
import { TILE } from '../grid/tiles.js';
import { applyDamage } from './damage.js';

/**
 * Return true if a Fire Pit tile is currently blazing and deadly.
 * Single pits (pulsing === false) are always active; pulsing rows alternate on odd turns.
 */
export function isFireTileActive(tile, turnNumber = 0) {
    if (!tile || tile.type !== TILE.FIRE_PIT) return false;
    if (!tile.pulsing) return true;
    return turnNumber % 2 === 1;
}

/**
 * Run the Environment phase in exact order:
 * 1. Decay slime trails
 * 2. Spike walls hit orthogonal neighbours (player + enemies)
 * 3. Active fire pits burn occupants (player + enemies)
 * 4. Standing on active slime damages the player
 */
export function runEnvironment(state) {
    const events = [];

    // 1. Decay slime trails
    const activeSlime = [];
    state.grid.forEach((tile) => {
        if (tile.slimeTurns > 0) {
            tile.slimeTurns -= 1;
            if (tile.slimeTurns > 0) {
                activeSlime.push({ x: tile.x, y: tile.y, turns: tile.slimeTurns });
            }
        }
    });
    events.push(ev(EV.SLIME_TRAIL, { tiles: activeSlime, replace: true }));

    // 2. Spike walls
    const spikeWalls = state.grid.tilesOfType(TILE.SPIKE_WALL);
    const spikeTiles = [];
    const spikeHitCoords = [];
    for (const wall of spikeWalls) {
        for (const n of state.grid.neighbors(wall.x, wall.y, DIRS4)) {
            const dx = n.x - wall.x;
            const dy = n.y - wall.y;
            spikeHitCoords.push(n);
            if (!spikeTiles.some((t) => t.x === n.x && t.y === n.y && t.dx === dx && t.dy === dy)) {
                spikeTiles.push({ x: n.x, y: n.y, dx, dy });
            }
        }
    }
    if (spikeTiles.length > 0) {
        events.push(ev(EV.SPIKES, { tiles: spikeTiles }));
    }
    for (const n of spikeHitCoords) {
        if (state.player.x === n.x && state.player.y === n.y) {
            events.push(...applyDamage(state, state.player, state.balance.hazards.spikeDamage, 'spikes'));
        }
        const enemy = state.enemyAt(n.x, n.y);
        if (enemy) {
            events.push(...applyDamage(state, enemy, state.balance.hazards.spikeDamage, 'spikes'));
        }
    }

    // 3. Fire pits (only active / blazing pits flare and burn)
    const activeFirePits = state.grid
        .tilesOfType(TILE.FIRE_PIT)
        .filter((pit) => isFireTileActive(pit, state.turnNumber));
    if (activeFirePits.length > 0) {
        events.push(
            ev(EV.FIRE_FLARE, {
                tiles: activeFirePits.map((t) => ({ x: t.x, y: t.y })),
            }),
        );
    }
    for (const pit of activeFirePits) {
        if (state.player.x === pit.x && state.player.y === pit.y) {
            events.push(...applyDamage(state, state.player, state.balance.hazards.fireDamage, 'fire'));
        }
        const enemy = state.enemyAt(pit.x, pit.y);
        if (enemy) {
            const dmg = enemy.isBoss
                ? state.balance.hazards.bossFireDamage
                : state.balance.hazards.fireDamage;
            events.push(...applyDamage(state, enemy, dmg, 'fire'));
        }
    }

    // 4. Player standing on slime trail (unless Slime-Proof Boots equipped)
    const playerTile = state.grid.get(state.player.x, state.player.y);
    if (
        !state.player.dead &&
        !state.player.hasRelic('slimeBoots') &&
        playerTile &&
        playerTile.slimeTurns > 0
    ) {
        events.push(...applyDamage(state, state.player, state.balance.hazards.slimeDamage, 'slime'));
    }

    // 5. Death check
    if (state.player.dead && !state.over) {
        state.over = true;
        events.push(log('You died!', 'skull'));
        events.push(
            ev(EV.PLAYER_DIED, {
                xp: state.player.xp,
                dungeonsCleared: state.dungeonsCleared,
            }),
        );
    }

    return events;
}
