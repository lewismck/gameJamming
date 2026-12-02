import { EV, ev, log } from '../events.js';
import { TILE } from '../grid/tiles.js';
import { checkLevelUp } from '../relics.js';

/**
 * Open a chest on (x, y) if present. Turns the tile into floor and awards
 * capped HP (overflow grants XP, bug B8) or a fireball charge.
 */
export function openChest(state, x, y) {
    const tile = state.grid.get(x, y);
    if (!tile || tile.type !== TILE.CHEST) return [];

    const content = tile.chest;
    tile.type = TILE.FLOOR;
    tile.chest = null;

    const events = [ev(EV.TILE_CHANGED, { x, y, type: TILE.FLOOR })];

    if (content === 'health') {
        const overflow = state.player.heal(1);
        if (overflow > 0) {
            const overflowXp = state.balance.progression.overflowHealthXp;
            state.player.xp += overflowXp;
            events.push(log(`Chest held a potion, but HP is full (+${overflowXp} XP)`, 'heartFull'));
            events.push(ev(EV.CHEST_OPENED, { x, y, content, overflowXp }));
            events.push(...checkLevelUp(state));
        } else {
            events.push(log('You opened a chest and found a health potion!', 'heartFull'));
            events.push(ev(EV.CHEST_OPENED, { x, y, content, overflowXp: 0 }));
        }
    } else if (content === 'fireball') {
        state.player.fireballCharges += 1;
        events.push(log('You opened a chest and found a fireball spell!', 'fire'));
        events.push(ev(EV.CHEST_OPENED, { x, y, content, overflowXp: 0 }));
    }

    return events;
}
